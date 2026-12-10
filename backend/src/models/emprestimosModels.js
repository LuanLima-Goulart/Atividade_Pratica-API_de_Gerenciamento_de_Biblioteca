const db = require("../config/db");

const buscarTodos = async () => {
    const [emprestimos] = await db.query(
        `SELECT
            e.id AS id_Emprestimos,
            e.usuarios_id,
            e.livros_id,
            u.nome_completo AS nome_Usuarios,
            l.título AS nome_Livros,
            l.subtitulo,
            l.capa,
            l.sinopse,
            l.numero_paginas,
            l.faixa_etaria,
            l.preco,
            l.idioma,
            l.criado_por,
            GROUP_CONCAT(DISTINCT a.nome_completo SEPARATOR ', ') AS nome_Autores,
            GROUP_CONCAT(DISTINCT g.nome SEPARATOR ', ') AS generos,
            e.data_emprestimo,
            e.data_devolucao
        FROM Emprestimos e
        INNER JOIN Usuarios u ON e.usuarios_id = u.id
        INNER JOIN Livros l ON e.livros_id = l.id
        LEFT JOIN Autores_Livros al ON l.id = al.livros_id
        LEFT JOIN Autores a ON al.autores_id = a.id
        LEFT JOIN Livros_Generos lg ON l.id = lg.livros_id
        LEFT JOIN Generos g ON lg.generos_id = g.id
        GROUP BY
            e.id, e.usuarios_id, e.livros_id, u.nome_completo, l.título,
            l.subtitulo, l.capa, l.sinopse, l.numero_paginas, l.faixa_etaria,
            l.preco, l.idioma, l.criado_por, e.data_emprestimo, e.data_devolucao;`
    );

    return emprestimos;
};

const buscarPorUsuario = async (usuarios_id) => {
    const [emprestimos] = await db.query(
        `SELECT
            e.id AS id_Emprestimos,
            e.usuarios_id,
            e.livros_id,
            u.nome_completo AS nome_Usuarios,
            l.título AS nome_Livros,
            l.subtitulo,
            l.capa,
            l.sinopse,
            l.numero_paginas,
            l.faixa_etaria,
            l.preco,
            l.idioma,
            l.criado_por,
            GROUP_CONCAT(DISTINCT a.nome_completo SEPARATOR ', ') AS nome_Autores,
            GROUP_CONCAT(DISTINCT g.nome SEPARATOR ', ') AS generos,
            e.data_emprestimo,
            e.data_devolucao
        FROM Emprestimos e
        INNER JOIN Usuarios u ON e.usuarios_id = u.id
        INNER JOIN Livros l ON e.livros_id = l.id
        LEFT JOIN Autores_Livros al ON l.id = al.livros_id
        LEFT JOIN Autores a ON al.autores_id = a.id
        LEFT JOIN Livros_Generos lg ON l.id = lg.livros_id
        LEFT JOIN Generos g ON lg.generos_id = g.id
        WHERE e.usuarios_id = ?
        GROUP BY
            e.id, e.usuarios_id, e.livros_id, u.nome_completo, l.título,
            l.subtitulo, l.capa, l.sinopse, l.numero_paginas, l.faixa_etaria,
            l.preco, l.idioma, l.criado_por, e.data_emprestimo, e.data_devolucao;`,
        [usuarios_id]
    );

    return emprestimos;
};

const buscarPorUsuarioELivro = async (usuarios_id, livros_id) => {
    const [linhas] = await db.query(
        "SELECT * FROM Emprestimos WHERE usuarios_id = ? AND livros_id = ? LIMIT 1;",
        [usuarios_id, livros_id]
    );
    return linhas[0] || null;
};

const buscarId = async (id) => {
    const [emprestimos] = await db.query(
        `SELECT
            e.id AS id_Emprestimos,
            e.usuarios_id,
            e.livros_id,
            u.nome_completo AS nome_Usuarios,
            l.título AS nome_Livros,
            GROUP_CONCAT(a.nome_completo SEPARATOR ', ') AS nome_Autores,
            e.data_emprestimo,
            e.data_devolucao
        FROM Emprestimos e
        INNER JOIN Usuarios u ON e.usuarios_id = u.id
        INNER JOIN Livros l ON e.livros_id = l.id
        LEFT JOIN Autores_Livros al ON l.id = al.livros_id
        LEFT JOIN Autores a ON al.autores_id = a.id
        WHERE e.id = ?
        GROUP BY e.id, e.usuarios_id, e.livros_id, u.nome_completo, l.título, e.data_emprestimo, e.data_devolucao;`,
        [id]
    );

    return emprestimos[0];
};

const criar = async (data_emprestimo, data_devolucao, usuarios_id, livros_id) => {
    const [emprestimo] = await db.query(
        "INSERT INTO Emprestimos (data_emprestimo, data_devolucao, usuarios_id, livros_id) VALUES (?, ?, ?, ?);",
        [data_emprestimo, data_devolucao, usuarios_id, livros_id]
    );

    return {
        id: emprestimo.insertId,
        data_emprestimo,
        data_devolucao,
        usuarios_id,
        livros_id
    };
};

const editar = async (id, data_emprestimo, data_devolucao, usuarios_id, livros_id) => {
    await db.query(
        "UPDATE Emprestimos SET data_emprestimo=?, data_devolucao=?, usuarios_id=?, livros_id=? WHERE id=?;",
        [data_emprestimo, data_devolucao, usuarios_id, livros_id, id]
    );

    return {
        id,
        data_emprestimo,
        data_devolucao,
        usuarios_id,
        livros_id
    };
};

const deletar = async (id) => {
    const [resultado] = await db.query(
        "DELETE FROM Emprestimos WHERE id=?;",
        [id]
    );

    return resultado.affectedRows;
};

const buscarPorLivro = async (livros_id) => {
    const [emprestimos] = await db.query(
        "SELECT * FROM Emprestimos WHERE livros_id = ?;",
        [livros_id]
    );

    return emprestimos;
};

module.exports = {
    buscarTodos,
    buscarId,
    criar,
    editar,
    deletar,
    buscarPorLivro,
    buscarPorUsuario,
    buscarPorUsuarioELivro,
    buscarEmprestimosPorLivro: buscarPorLivro
};
