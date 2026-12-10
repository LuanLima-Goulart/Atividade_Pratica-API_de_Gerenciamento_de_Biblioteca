const db = require("../config/db");

const buscarTodos = async (genero, criadoPor) => {
    let sql = `
        SELECT
            l.id,
            l.título,
            l.subtitulo,
            l.estado_publicacao,
            l.capa,
            l.conteudo,
            l.data_lancamento,
            l.faixa_etaria,
            l.preco,
            l.idioma,
            l.isbn,
            l.ano_publicacao,
            l.numero_paginas,
            l.sinopse,
            l.criado_por,
            u.nome_completo AS criador_nome,
            GROUP_CONCAT(DISTINCT a.nome_completo SEPARATOR ', ') AS autores,
            GROUP_CONCAT(DISTINCT g.nome SEPARATOR ', ') AS generos
        FROM Livros l
        LEFT JOIN Usuarios u ON l.criado_por = u.id
        LEFT JOIN Autores_Livros al ON l.id = al.livros_id
        LEFT JOIN Autores a ON al.autores_id = a.id
        LEFT JOIN Livros_Generos lg ON l.id = lg.livros_id
        LEFT JOIN Generos g ON lg.generos_id = g.id
    `;

    const condicoes = [];
    const parametros = [];

    if (genero) {
        condicoes.push(`
            l.id IN (
                SELECT lg2.livros_id
                FROM Livros_Generos lg2
                INNER JOIN Generos g2 ON lg2.generos_id = g2.id
                WHERE LOWER(g2.nome) = LOWER(?)
            )
        `);
        parametros.push(genero);
    }

    if (criadoPor !== undefined && criadoPor !== null && criadoPor !== "") {
        condicoes.push("l.criado_por = ?");
        parametros.push(Number(criadoPor));
    }

    if (condicoes.length > 0) {
        sql += ` WHERE ${condicoes.join(" AND ")} `;
    }

    sql += `
        GROUP BY
            l.id, l.título, l.subtitulo, l.estado_publicacao, l.capa, l.conteudo,
            l.data_lancamento, l.faixa_etaria, l.preco, l.idioma, l.isbn,
            l.ano_publicacao, l.numero_paginas, l.sinopse, l.criado_por, u.nome_completo
        ORDER BY l.id DESC;
    `;

    const [livros] = await db.query(sql, parametros);

    return livros;
};

const buscarId = async (id) => {
    const [livros] = await db.query(
        `SELECT
            l.id,
            l.título,
            l.subtitulo,
            l.estado_publicacao,
            l.capa,
            l.conteudo,
            l.data_lancamento,
            l.faixa_etaria,
            l.preco,
            l.idioma,
            l.isbn,
            l.ano_publicacao,
            l.numero_paginas,
            l.sinopse,
            l.criado_por,
            u.nome_completo AS criador_nome,
            GROUP_CONCAT(DISTINCT a.nome_completo SEPARATOR ', ') AS autores,
            GROUP_CONCAT(DISTINCT g.nome SEPARATOR ', ') AS generos
        FROM Livros l
        LEFT JOIN Usuarios u ON l.criado_por = u.id
        LEFT JOIN Autores_Livros al ON l.id = al.livros_id
        LEFT JOIN Autores a ON al.autores_id = a.id
        LEFT JOIN Livros_Generos lg ON l.id = lg.livros_id
        LEFT JOIN Generos g ON lg.generos_id = g.id
        WHERE l.id = ?
        GROUP BY
            l.id, l.título, l.subtitulo, l.estado_publicacao, l.capa, l.conteudo,
            l.data_lancamento, l.faixa_etaria, l.preco, l.idioma, l.isbn,
            l.ano_publicacao, l.numero_paginas, l.sinopse, l.criado_por, u.nome_completo;`,
        [id]
    );

    return livros[0];
};

const buscarPorUsuario = async (usuarioId) => {
    return await buscarTodos(null, usuarioId);
};

function normalizarListaGeneros(generosEntrada) {
    if (!generosEntrada) return [];
    const brutos = Array.isArray(generosEntrada)
        ? generosEntrada.flatMap(item => String(item || "").split(/[,;/]/))
        : String(generosEntrada).split(/[,;/]/);

    const vistos = new Set();
    const resultado = [];

    for (const item of brutos) {
        const limpo = item.trim();
        if (!limpo) continue;
        const chave = limpo.toLowerCase();
        if (vistos.has(chave)) continue;
        vistos.add(chave);
        resultado.push(limpo);
    }

    return resultado;
}

async function vincularGeneros(livroId, generosEntrada) {
    const listaGeneros = normalizarListaGeneros(generosEntrada);
    for (const nomeGenero of listaGeneros) {
        const [encontrados] = await db.query(
            "SELECT id FROM Generos WHERE LOWER(nome) = LOWER(?) LIMIT 1;",
            [nomeGenero]
        );
        let generoId;
        if (encontrados.length > 0) {
            generoId = encontrados[0].id;
        } else {
            const [inserido] = await db.query(
                "INSERT INTO Generos (nome) VALUES (?);",
                [nomeGenero]
            );
            generoId = inserido.insertId;
        }
        await db.query(
            "INSERT IGNORE INTO Livros_Generos (livros_id, generos_id) VALUES (?, ?);",
            [livroId, generoId]
        );
    }
}

async function vincularAutoresEGeneros(livroId, autoresTexto, generosTexto) {
    if (autoresTexto) {
        const listaAutores = Array.isArray(autoresTexto)
            ? autoresTexto.map(item => String(item).trim()).filter(Boolean)
            : String(autoresTexto).split(",").map(item => item.trim()).filter(Boolean);
        for (const nomeAutor of listaAutores) {
            const [encontrados] = await db.query(
                "SELECT id FROM Autores WHERE LOWER(nome_completo) = LOWER(?) LIMIT 1;",
                [nomeAutor]
            );
            let autorId;
            if (encontrados.length > 0) {
                autorId = encontrados[0].id;
            } else {
                const [inserido] = await db.query(
                    "INSERT INTO Autores (nome_completo, nacionalidade) VALUES (?, ?);",
                    [nomeAutor, "Não informada"]
                );
                autorId = inserido.insertId;
            }
            await db.query(
                "INSERT IGNORE INTO Autores_Livros (autores_id, livros_id) VALUES (?, ?);",
                [autorId, livroId]
            );
        }
    }

    await vincularGeneros(livroId, generosTexto);
}

const criar = async (dados, isbnParam, anoParam, paginasParam, sinopseParam) => {
    const livroDados = typeof dados === "object" && dados !== null ? dados : {
        título: dados,
        isbn: isbnParam,
        ano_publicacao: anoParam,
        numero_paginas: paginasParam,
        sinopse: sinopseParam
    };

    const tituloFinal = livroDados.título || livroDados.titulo;
    const subtituloFinal = livroDados.subtitulo || null;
    const estadoFinal = livroDados.estado_publicacao || null;
    const capaFinal = livroDados.capa || null;
    const conteudoFinal = livroDados.conteudo || null;
    const dataLancamentoFinal = livroDados.data_lancamento || null;
    const faixaEtariaFinal = livroDados.faixa_etaria || null;
    const precoFinal = livroDados.preco !== undefined && livroDados.preco !== "" ? Number(livroDados.preco) : 0;
    const idiomaFinal = livroDados.idioma || null;
    const isbnFinal = livroDados.isbn || String(Date.now());
    const anoFinal = livroDados.ano_publicacao || (dataLancamentoFinal ? String(dataLancamentoFinal).slice(0, 4) : null);
    const paginasFinal = Number(livroDados.numero_paginas || 0);
    const sinopseFinal = livroDados.sinopse || "";
    const criadoPorFinal = livroDados.criado_por ? Number(livroDados.criado_por) : null;

    const [livro] = await db.query(
        `INSERT INTO Livros (
            título, subtitulo, estado_publicacao, capa, conteudo,
            data_lancamento, faixa_etaria, preco, idioma,
            isbn, ano_publicacao, numero_paginas, sinopse, criado_por
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        [
            tituloFinal, subtituloFinal, estadoFinal, capaFinal, conteudoFinal,
            dataLancamentoFinal, faixaEtariaFinal, isNaN(precoFinal) ? 0 : precoFinal, idiomaFinal,
            isbnFinal, anoFinal, isNaN(paginasFinal) ? 0 : paginasFinal, sinopseFinal,
            isNaN(criadoPorFinal) ? null : criadoPorFinal
        ]
    );

    await vincularAutoresEGeneros(livro.insertId, livroDados.autores, livroDados.generos || livroDados.tags);

    return await buscarId(livro.insertId);
};

const editar = async (id, título, isbn, ano_publicacao, numero_paginas, sinopse) => {
    await db.query(
        "UPDATE Livros SET título=?, isbn=?, ano_publicacao=?, numero_paginas=?, sinopse=? WHERE id=?;",
        [título, isbn, ano_publicacao, numero_paginas, sinopse, id]
    );

    return {
        id,
        título,
        isbn,
        ano_publicacao,
        numero_paginas,
        sinopse
    };
};

const atualizarClassificacao = async (id, faixa_etaria) => {
    await db.query(
        "UPDATE Livros SET faixa_etaria = ? WHERE id = ?;",
        [faixa_etaria, id]
    );

    return await buscarId(id);
};

const atualizarGeneros = async (id, generosEntrada) => {
    await db.query("DELETE FROM Livros_Generos WHERE livros_id = ?;", [id]);
    await vincularGeneros(id, generosEntrada);
    return await buscarId(id);
};

const deletar = async (id) => {
    const [resultado] = await db.query(
        "DELETE FROM Livros WHERE id=?;",
        [id]
    );

    return resultado.affectedRows;
};

const buscarPorAutor = async (autorId) => {
    const [livros] = await db.query(
        `SELECT l.* FROM Livros l
         INNER JOIN Autores_Livros al ON l.id = al.livros_id
         WHERE al.autores_id = ?;`,
        [autorId]
    );

    return livros;
};

const buscarEmprestimosPorLivro = async (livroId) => {
    const [emprestimos] = await db.query(
        "SELECT * FROM Emprestimos WHERE livros_id = ?;",
        [livroId]
    );

    return emprestimos;
};

module.exports = {
    buscarTodos,
    buscarId,
    buscarPorUsuario,
    criar,
    editar,
    atualizarClassificacao,
    atualizarGeneros,
    deletar,
    buscarPorAutor,
    buscarLivrosPorAutor: buscarPorAutor,
    buscarEmprestimosPorLivro,
    buscarEmprestimos: buscarEmprestimosPorLivro
};
