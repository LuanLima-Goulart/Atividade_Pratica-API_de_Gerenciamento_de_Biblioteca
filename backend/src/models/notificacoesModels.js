const db = require("../config/db");

async function criar(usuarioId, titulo, mensagem) {
    const [resultado] = await db.query(
        "INSERT INTO Notificacoes (usuarios_id, titulo, mensagem) VALUES (?, ?, ?);",
        [usuarioId, titulo, mensagem]
    );
    return {
        id: resultado.insertId,
        usuarios_id: usuarioId,
        titulo,
        mensagem,
        lida: 0
    };
}

async function buscarPorUsuario(usuarioId) {
    const [linhas] = await db.query(
        "SELECT id, usuarios_id, titulo, mensagem, lida, criado_em FROM Notificacoes WHERE usuarios_id = ? ORDER BY criado_em DESC, id DESC;",
        [usuarioId]
    );
    return linhas;
}

async function contarNaoLidas(usuarioId) {
    const [linhas] = await db.query(
        "SELECT COUNT(*) AS total FROM Notificacoes WHERE usuarios_id = ? AND lida = 0;",
        [usuarioId]
    );
    return linhas[0] ? Number(linhas[0].total) : 0;
}

async function marcarComoLida(id, usuarioId) {
    const [resultado] = await db.query(
        "UPDATE Notificacoes SET lida = 1 WHERE id = ? AND usuarios_id = ?;",
        [id, usuarioId]
    );
    return resultado.affectedRows;
}

async function marcarTodasComoLidas(usuarioId) {
    const [resultado] = await db.query(
        "UPDATE Notificacoes SET lida = 1 WHERE usuarios_id = ? AND lida = 0;",
        [usuarioId]
    );
    return resultado.affectedRows;
}

module.exports = {
    criar,
    buscarPorUsuario,
    contarNaoLidas,
    marcarComoLida,
    marcarTodasComoLidas
};
