const db = require("../config/db");

async function verificarCompra(usuarioId, livroId) {
    const [linhas] = await db.query(
        "SELECT id, valor_pago, data_compra FROM Compras WHERE usuarios_id = ? AND livros_id = ? LIMIT 1;",
        [usuarioId, livroId]
    );
    return linhas[0] || null;
}

async function buscarIdsLivrosComprados(usuarioId) {
    const [linhas] = await db.query(
        "SELECT livros_id FROM Compras WHERE usuarios_id = ?;",
        [usuarioId]
    );
    return linhas.map(item => Number(item.livros_id));
}

async function buscarLivrosComprados(usuarioId) {
    const [linhas] = await db.query(
        `SELECT
            c.id AS compra_id,
            c.valor_pago,
            c.data_compra,
            l.id,
            l.título AS titulo,
            l.subtitulo,
            l.capa,
            l.faixa_etaria,
            l.preco,
            l.idioma,
            l.numero_paginas,
            l.sinopse,
            l.criado_por,
            GROUP_CONCAT(DISTINCT a.nome_completo SEPARATOR ', ') AS autores,
            GROUP_CONCAT(DISTINCT g.nome SEPARATOR ', ') AS generos
        FROM Compras c
        INNER JOIN Livros l ON c.livros_id = l.id
        LEFT JOIN Autores_Livros al ON l.id = al.livros_id
        LEFT JOIN Autores a ON al.autores_id = a.id
        LEFT JOIN Livros_Generos lg ON l.id = lg.livros_id
        LEFT JOIN Generos g ON lg.generos_id = g.id
        WHERE c.usuarios_id = ?
        GROUP BY
            c.id, c.valor_pago, c.data_compra, l.id, l.título, l.subtitulo,
            l.capa, l.faixa_etaria, l.preco, l.idioma, l.numero_paginas,
            l.sinopse, l.criado_por
        ORDER BY c.data_compra DESC;`,
        [usuarioId]
    );
    return linhas;
}

async function comprarLivroTransacao(usuarioId, livroId) {
    const conexao = await db.getConnection();
    try {
        await conexao.beginTransaction();

        const [livros] = await conexao.query(
            "SELECT id, título, preco, criado_por FROM Livros WHERE id = ? FOR UPDATE;",
            [livroId]
        );
        if (livros.length === 0) {
            await conexao.rollback();
            return { status: 404, mensagem: "Livro não encontrado." };
        }

        const livro = livros[0];
        if (livro.criado_por && Number(livro.criado_por) === Number(usuarioId)) {
            await conexao.rollback();
            return { status: 400, mensagem: "Você é o autor deste livro e já possui acesso gratuito." };
        }

        const [jaComprou] = await conexao.query(
            "SELECT id FROM Compras WHERE usuarios_id = ? AND livros_id = ? FOR UPDATE;",
            [usuarioId, livroId]
        );
        if (jaComprou.length > 0) {
            await conexao.rollback();
            return { status: 409, mensagem: "Você já possui este livro." };
        }

        const [usuarios] = await conexao.query(
            "SELECT id, saldo FROM Usuarios WHERE id = ? FOR UPDATE;",
            [usuarioId]
        );
        if (usuarios.length === 0) {
            await conexao.rollback();
            return { status: 404, mensagem: "Usuário não encontrado." };
        }

        const precoLivro = Number(livro.preco || 0);
        const saldoAtual = Number(usuarios[0].saldo || 0);

        if (saldoAtual < precoLivro) {
            await conexao.rollback();
            return {
                status: 400,
                mensagem: `Saldo insuficiente. Seu saldo é R$ ${saldoAtual.toFixed(2)} e o livro custa R$ ${precoLivro.toFixed(2)}.`
            };
        }

        const novoSaldo = Number((saldoAtual - precoLivro).toFixed(2));

        await conexao.query(
            "UPDATE Usuarios SET saldo = ? WHERE id = ?;",
            [novoSaldo, usuarioId]
        );

        const [compraResult] = await conexao.query(
            "INSERT INTO Compras (usuarios_id, livros_id, valor_pago) VALUES (?, ?, ?);",
            [usuarioId, livroId, precoLivro]
        );

        await conexao.commit();

        return {
            status: 201,
            mensagem: "Livro comprado com sucesso!",
            saldo: novoSaldo,
            compra: {
                id: compraResult.insertId,
                usuarios_id: usuarioId,
                livros_id: livroId,
                valor_pago: precoLivro
            }
        };
    } catch (erro) {
        await conexao.rollback();
        throw erro;
    } finally {
        conexao.release();
    }
}

module.exports = {
    verificarCompra,
    buscarIdsLivrosComprados,
    buscarLivrosComprados,
    comprarLivroTransacao
};
