const notificacoesModel = require("../models/notificacoesModels");

async function listarNotificacoes(req, res) {
    try {
        const notificacoes = await notificacoesModel.buscarPorUsuario(req.usuario.id);
        return res.json(notificacoes);
    } catch (error) {
        console.error(error);
        return res.status(500).json({ mensagem: "Erro ao buscar notificações." });
    }
}

async function marcarComoLida(req, res) {
    try {
        const id = Number(req.params.id);
        await notificacoesModel.marcarComoLida(id, req.usuario.id);
        return res.json({ mensagem: "Notificação marcada como lida." });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ mensagem: "Erro ao atualizar notificação." });
    }
}

async function marcarTodasComoLidas(req, res) {
    try {
        await notificacoesModel.marcarTodasComoLidas(req.usuario.id);
        return res.json({ mensagem: "Todas as notificações foram marcadas como lidas." });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ mensagem: "Erro ao atualizar notificações." });
    }
}

module.exports = {
    listarNotificacoes,
    marcarComoLida,
    marcarTodasComoLidas
};
