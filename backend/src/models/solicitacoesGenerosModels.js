const db = require("../config/db");

async function criar({ usuarios_id, nome_genero }) {
    const [resultado] = await db.query(
        `INSERT INTO Solicitacoes_Generos (usuarios_id, nome_genero, status)
         VALUES (?, ?, 'pendente');`,
        [usuarios_id, nome_genero]
    );
    return await buscarPorId(resultado.insertId);
}

async function buscarTodas() {
    const [linhas] = await db.query(
        `SELECT
            s.id,
            s.usuarios_id,
            s.nome_genero,
            s.status,
            s.criado_em,
            u.nome_completo AS usuario_nome,
            u.email AS usuario_email
        FROM Solicitacoes_Generos s
        INNER JOIN Usuarios u ON s.usuarios_id = u.id
        ORDER BY FIELD(s.status, 'pendente', 'aprovada', 'recusada'), s.criado_em DESC;`
    );
    return linhas;
}

async function buscarPorUsuario(usuarioId) {
    const [linhas] = await db.query(
        `SELECT id, usuarios_id, nome_genero, status, criado_em
         FROM Solicitacoes_Generos
         WHERE usuarios_id = ?
         ORDER BY criado_em DESC, id DESC;`,
        [usuarioId]
    );
    return linhas;
}

async function buscarPorId(id) {
    const [linhas] = await db.query(
        `SELECT
            s.id,
            s.usuarios_id,
            s.nome_genero,
            s.status,
            s.criado_em,
            u.nome_completo AS usuario_nome,
            u.email AS usuario_email
        FROM Solicitacoes_Generos s
        LEFT JOIN Usuarios u ON s.usuarios_id = u.id
        WHERE s.id = ?;`,
        [id]
    );
    return linhas[0] || null;
}

async function buscarPendentePorNome(nomeGenero) {
    const [linhas] = await db.query(
        `SELECT id FROM Solicitacoes_Generos
         WHERE LOWER(nome_genero) = LOWER(?) AND status = 'pendente'
         LIMIT 1;`,
        [nomeGenero]
    );
    return linhas[0] || null;
}

async function atualizarStatus(id, status) {
    await db.query(
        "UPDATE Solicitacoes_Generos SET status = ? WHERE id = ?;",
        [status, id]
    );
    return await buscarPorId(id);
}

module.exports = {
    criar,
    buscarTodas,
    buscarPorUsuario,
    buscarPorId,
    buscarPendentePorNome,
    atualizarStatus
};
