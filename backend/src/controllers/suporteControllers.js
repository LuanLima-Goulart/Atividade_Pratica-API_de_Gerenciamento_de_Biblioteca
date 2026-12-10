const suporteModel = require("../models/suporteModels");
const usuariosModel = require("../models/usuariosModels");
const notificacoesModel = require("../models/notificacoesModels");

async function minhasMensagens(req, res) {
    try {
        const mensagens = await suporteModel.buscarMensagensUsuario(req.usuario.id);
        return res.json(mensagens);
    } catch (error) {
        console.error(error);
        return res.status(500).json({ mensagem: "Erro ao carregar histórico de suporte." });
    }
}

async function enviarMensagem(req, res) {
    try {
        const mensagem = req.body && req.body.mensagem ? String(req.body.mensagem).trim() : "";

        if (!mensagem) {
            return res.status(400).json({ mensagem: "Digite uma mensagem antes de enviar." });
        }

        const criada = await suporteModel.criarMensagem({
            usuarios_id: req.usuario.id,
            remetente_tipo: "usuario",
            mensagem,
            respondido: 0
        });

        return res.status(201).json({
            mensagem: "Mensagem enviada para o suporte!",
            registro: criada
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ mensagem: "Erro ao enviar mensagem de suporte." });
    }
}

async function listarConversasAdmin(req, res) {
    try {
        const conversas = await suporteModel.listarConversasAdmin();
        return res.json(conversas);
    } catch (error) {
        console.error(error);
        return res.status(500).json({ mensagem: "Erro ao listar conversas de suporte." });
    }
}

async function buscarConversaUsuarioAdmin(req, res) {
    try {
        const usuarioId = Number(req.params.usuarioId);
        const usuario = await usuariosModel.buscarPorId(usuarioId);
        if (!usuario) {
            return res.status(404).json({ mensagem: "Usuário não encontrado." });
        }

        const mensagens = await suporteModel.buscarMensagensUsuario(usuarioId);
        return res.json({
            usuario: {
                id: usuario.id,
                nome_completo: usuario.nome_completo,
                email: usuario.email,
                foto_perfil: usuario.foto_perfil || null
            },
            mensagens
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ mensagem: "Erro ao carregar conversa de suporte." });
    }
}

async function responderUsuarioAdmin(req, res) {
    try {
        const usuarioId = Number(req.params.usuarioId);
        const mensagem = req.body && req.body.mensagem ? String(req.body.mensagem).trim() : "";

        if (!mensagem) {
            return res.status(400).json({ mensagem: "Digite uma resposta antes de enviar." });
        }

        const usuario = await usuariosModel.buscarPorId(usuarioId);
        if (!usuario) {
            return res.status(404).json({ mensagem: "Usuário não encontrado." });
        }

        const respostaCriada = await suporteModel.criarMensagem({
            usuarios_id: usuarioId,
            remetente_tipo: "admin",
            mensagem,
            respondido: 1
        });

        await suporteModel.marcarMensagensUsuarioComoRespondidas(usuarioId);

        await notificacoesModel.criar(
            usuarioId,
            "Nova resposta do Suporte",
            `O administrador respondeu sua mensagem na página Ajuda: "${mensagem.slice(0, 140)}${mensagem.length > 140 ? "..." : ""}"`
        );

        return res.status(201).json({
            mensagem: "Resposta enviada ao usuário!",
            registro: respostaCriada
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ mensagem: "Erro ao enviar resposta de suporte." });
    }
}

module.exports = {
    minhasMensagens,
    enviarMensagem,
    listarConversasAdmin,
    buscarConversaUsuarioAdmin,
    responderUsuarioAdmin
};
