const fs = require("fs");
const path = require("path");
const usuariosModel = require("../models/usuariosModels");
const livrosModel = require("../models/livrosModels");
const solicitacoesMusicasModel = require("../models/solicitacoesMusicasModels");
const { formatarUsuarioResposta } = require("./usuariosControllers");
const { montarLivroSemConteudo } = require("./livrosControllers");
const { PASTA_MUSICAS_PENDENTES } = require("./musicasControllers");

async function listarUsuariosAdmin(req, res) {
    try {
        const usuarios = await usuariosModel.buscarTodos();
        return res.json(usuarios.map(formatarUsuarioResposta));
    } catch (error) {
        console.error(error);
        return res.status(500).json({ mensagem: "Erro ao listar usuários." });
    }
}

async function detalhesUsuarioAdmin(req, res) {
    try {
        const id = Number(req.params.id);
        const usuario = await usuariosModel.buscarPorId(id);

        if (!usuario) {
            return res.status(404).json({ mensagem: "Usuário não encontrado." });
        }

        const livros = await livrosModel.buscarPorUsuario(id);
        const livrosFormatados = livros.map(l => montarLivroSemConteudo(l, req.usuario, new Set()));

        return res.json({
            usuario: formatarUsuarioResposta(usuario),
            livros: livrosFormatados
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ mensagem: "Erro ao buscar detalhes do usuário." });
    }
}

async function deletarUsuarioAdmin(req, res) {
    try {
        const id = Number(req.params.id);

        if (Number(req.usuario.id) === id) {
            return res.status(400).json({
                mensagem: "Você não pode deletar sua própria conta de administrador."
            });
        }

        const usuario = await usuariosModel.buscarPorId(id);
        if (!usuario) {
            return res.status(404).json({ mensagem: "Usuário não encontrado." });
        }

        const musicasPendentes = await solicitacoesMusicasModel.buscarPendentesPorUsuario(id);
        for (const item of musicasPendentes) {
            if (item.caminho_arquivo) {
                const arquivoFisico = path.join(PASTA_MUSICAS_PENDENTES, path.basename(item.caminho_arquivo));
                if (fs.existsSync(arquivoFisico)) {
                    fs.unlinkSync(arquivoFisico);
                }
            }
        }

        await usuariosModel.excluir(id);

        return res.json({
            mensagem: "Conta do usuário deletada com sucesso!"
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ mensagem: "Erro ao deletar conta do usuário." });
    }
}

module.exports = {
    listarUsuariosAdmin,
    detalhesUsuarioAdmin,
    deletarUsuarioAdmin
};
