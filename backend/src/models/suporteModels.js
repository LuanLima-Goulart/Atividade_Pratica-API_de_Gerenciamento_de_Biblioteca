const db = require("../config/db");

async function criarMensagem({ usuarios_id, remetente_tipo, mensagem, respondido = 0 }) {
    const [resultado] = await db.query(
        `INSERT INTO Mensagens_Suporte (usuarios_id, remetente_tipo, mensagem, respondido)
         VALUES (?, ?, ?, ?);`,
        [usuarios_id, remetente_tipo, mensagem, respondido ? 1 : 0]
    );
    const [linhas] = await db.query(
        "SELECT id, usuarios_id, remetente_tipo, mensagem, respondido, criado_em FROM Mensagens_Suporte WHERE id = ?;",
        [resultado.insertId]
    );
    return linhas[0];
}

async function buscarMensagensUsuario(usuarioId) {
    const [linhas] = await db.query(
        `SELECT id, usuarios_id, remetente_tipo, mensagem, respondido, criado_em
         FROM Mensagens_Suporte
         WHERE usuarios_id = ?
         ORDER BY criado_em ASC, id ASC;`,
        [usuarioId]
    );
    return linhas;
}

async function marcarMensagensUsuarioComoRespondidas(usuarioId) {
    await db.query(
        `UPDATE Mensagens_Suporte
         SET respondido = 1
         WHERE usuarios_id = ? AND remetente_tipo = 'usuario' AND respondido = 0;`,
        [usuarioId]
    );
}

async function listarConversasAdmin() {
    const [linhas] = await db.query(
        `SELECT
            u.id AS usuarios_id,
            u.nome_completo,
            u.email,
            u.foto_perfil,
            SUM(CASE WHEN m.remetente_tipo = 'usuario' AND m.respondido = 0 THEN 1 ELSE 0 END) AS nao_respondidas,
            COUNT(m.id) AS total_mensagens,
            MAX(m.criado_em) AS ultima_data,
            (
                SELECT m2.mensagem
                FROM Mensagens_Suporte m2
                WHERE m2.usuarios_id = u.id
                ORDER BY m2.criado_em DESC, m2.id DESC
                LIMIT 1
            ) AS ultima_mensagem
        FROM Mensagens_Suporte m
        INNER JOIN Usuarios u ON m.usuarios_id = u.id
        GROUP BY u.id, u.nome_completo, u.email, u.foto_perfil
        ORDER BY nao_respondidas DESC, ultima_data DESC;`
    );
    return linhas;
}

module.exports = {
    criarMensagem,
    buscarMensagensUsuario,
    marcarMensagensUsuarioComoRespondidas,
    listarConversasAdmin
};
