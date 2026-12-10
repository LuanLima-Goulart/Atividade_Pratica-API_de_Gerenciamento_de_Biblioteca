const db = require("../config/db");

async function criar({ usuarios_id, titulo, nome_arquivo, caminho_arquivo }) {
    const [resultado] = await db.query(
        `INSERT INTO Solicitacoes_Musicas (usuarios_id, titulo, nome_arquivo, caminho_arquivo, status)
         VALUES (?, ?, ?, ?, 'pendente');`,
        [usuarios_id, titulo, nome_arquivo, caminho_arquivo]
    );
    return await buscarPorId(resultado.insertId);
}

async function buscarTodas() {
    const [linhas] = await db.query(
        `SELECT
            s.id,
            s.usuarios_id,
            s.titulo,
            s.nome_arquivo,
            s.caminho_arquivo,
            s.status,
            s.criado_em,
            u.nome_completo AS usuario_nome,
            u.email AS usuario_email
        FROM Solicitacoes_Musicas s
        INNER JOIN Usuarios u ON s.usuarios_id = u.id
        ORDER BY FIELD(s.status, 'pendente', 'aprovada', 'recusada'), s.criado_em DESC;`
    );
    return linhas;
}

async function buscarPorUsuario(usuarioId) {
    const [linhas] = await db.query(
        `SELECT id, usuarios_id, titulo, nome_arquivo, status, criado_em
         FROM Solicitacoes_Musicas
         WHERE usuarios_id = ?
         ORDER BY criado_em DESC, id DESC;`,
        [usuarioId]
    );
    return linhas;
}

async function buscarPendentesPorUsuario(usuarioId) {
    const [linhas] = await db.query(
        `SELECT id, caminho_arquivo
         FROM Solicitacoes_Musicas
         WHERE usuarios_id = ? AND status = 'pendente';`,
        [usuarioId]
    );
    return linhas;
}

async function buscarPorId(id) {
    const [linhas] = await db.query(
        `SELECT
            s.id,
            s.usuarios_id,
            s.titulo,
            s.nome_arquivo,
            s.caminho_arquivo,
            s.status,
            s.criado_em,
            u.nome_completo AS usuario_nome,
            u.email AS usuario_email
        FROM Solicitacoes_Musicas s
        LEFT JOIN Usuarios u ON s.usuarios_id = u.id
        WHERE s.id = ?;`,
        [id]
    );
    return linhas[0] || null;
}

async function atualizarStatus(id, status, caminhoArquivo) {
    await db.query(
        "UPDATE Solicitacoes_Musicas SET status = ?, caminho_arquivo = ? WHERE id = ?;",
        [status, caminhoArquivo, id]
    );
    return await buscarPorId(id);
}

module.exports = {
    criar,
    buscarTodas,
    buscarPorUsuario,
    buscarPendentesPorUsuario,
    buscarPorId,
    atualizarStatus
};
