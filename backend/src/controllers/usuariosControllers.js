const usuariosModel = require("../models/usuariosModels");
const notificacoesModel = require("../models/notificacoesModels");
const { gerarHashSenha } = require("../utils/crypto/hash");
const { criptografar, extrairCpfDescriptografado } = require("../utils/crypto/criptografia");
const { salvarArquivoBase64 } = require("../utils/documentos");

function formatarUsuarioResposta(u) {
    const cpf = extrairCpfDescriptografado(u);
    return {
        id: u.id,
        nome_completo: u.nome_completo,
        cpf: cpf,
        data_nascimento: u.data_nascimento,
        email: u.email,
        telefone: u.telefone,
        tipo: u.tipo || "usuario",
        saldo: Number(u.saldo || 0),
        foto_perfil: u.foto_perfil || null,
        total_livros: u.total_livros !== undefined ? Number(u.total_livros) : undefined
    };
}

async function meuPerfil(req, res) {
    try {
        const usuario = await usuariosModel.buscarPorId(req.usuario.id);
        if (!usuario) {
            return res.status(404).json({ mensagem: "Usuário não encontrado!" });
        }

        const notificacoesNaoLidas = await notificacoesModel.contarNaoLidas(usuario.id);

        return res.json({
            ...formatarUsuarioResposta(usuario),
            notificacoes_nao_lidas: notificacoesNaoLidas
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ mensagem: "Erro ao carregar perfil do usuário." });
    }
}

async function listarUsuarios(req, res) {
    try {
        const usuarios = await usuariosModel.buscarTodos();
        const listaFormatada = usuarios.map(formatarUsuarioResposta);
        return res.json(listaFormatada);
    } catch (error) {
        console.error(error);
        return res.status(500).json({ mensagem: "Erro ao buscar usuários" });
    }
}

const pesquisarUsuario = async (req, res) => {
    try {
        const id = Number(req.params.id);
        if (req.usuario.tipo !== "admin" && Number(req.usuario.id) !== id) {
            return res.status(403).json({ mensagem: "Você não tem permissão para visualizar este usuário." });
        }

        const usuario = await usuariosModel.buscarPorId(id);

        if (!usuario) {
            return res.status(404).json({ mensagem: "Usuário não encontrado!" });
        }

        return res.json(formatarUsuarioResposta(usuario));
    } catch (error) {
        console.error(error);
        return res.status(500).json({ mensagem: "Erro ao buscar usuário" });
    }
};

async function atualizarUsuario(req, res) {
    try {
        const id = Number(req.params.id);
        if (req.usuario.tipo !== "admin" && Number(req.usuario.id) !== id) {
            return res.status(403).json({ mensagem: "Você não tem permissão para editar este usuário." });
        }

        const usuario = await usuariosModel.buscarPorId(id);

        if (!usuario) {
            return res.status(404).json({
                mensagem: "Usuário não encontrado!"
            });
        }

        const {
            cpf,
            nome_completo,
            nomeCompleto,
            data_nascimento,
            dataNascimento,
            dataAniversario,
            email,
            telefone,
            senha,
            foto_perfil,
            fotoPerfil
        } = req.body;

        const dadosAtualizados = {};

        const nome = nome_completo !== undefined ? nome_completo : nomeCompleto;
        if (nome !== undefined) {
            dadosAtualizados.nome_completo = nome;
        }

        const dataNasc = data_nascimento !== undefined
            ? data_nascimento
            : (dataNascimento !== undefined ? dataNascimento : dataAniversario);
        if (dataNasc !== undefined) {
            dadosAtualizados.data_nascimento = dataNasc;
        }

        if (email !== undefined) {
            dadosAtualizados.email = String(email).trim().toLowerCase();
        }

        if (telefone !== undefined) {
            dadosAtualizados.telefone = typeof telefone === "string" ? telefone.replace(/\D/g, "") : telefone;
        }

        if (cpf !== undefined) {
            const { iv: cpf_iv, tag: cpf_tag, valorCriptografado: cpfCriptografado } = criptografar(cpf);
            dadosAtualizados.cpf = cpfCriptografado;
            dadosAtualizados.cpf_iv = cpf_iv;
            dadosAtualizados.cpf_tag = cpf_tag;
        }

        if (senha !== undefined) {
            const { salt: senha_salt, hash: senha_hash } = await gerarHashSenha(senha);
            dadosAtualizados.senha_salt = senha_salt;
            dadosAtualizados.senha_hash = senha_hash;
        }

        const fotoRecebida = foto_perfil !== undefined ? foto_perfil : fotoPerfil;
        if (fotoRecebida !== undefined) {
            if (typeof fotoRecebida === "string" && fotoRecebida.startsWith("data:image/")) {
                const fotoSalva = salvarArquivoBase64(fotoRecebida, "perfis", `perfil_${id}`);
                if (fotoSalva) {
                    dadosAtualizados.foto_perfil = fotoSalva.url;
                }
            } else {
                dadosAtualizados.foto_perfil = fotoRecebida || null;
            }
        }

        if (Object.keys(dadosAtualizados).length === 0) {
            return res.status(400).json({
                mensagem: "Nenhum campo fornecido para atualização."
            });
        }

        await usuariosModel.atualizar(id, dadosAtualizados);

        return res.json({
            mensagem: "Usuário editado com sucesso!",
            foto_perfil: dadosAtualizados.foto_perfil !== undefined ? dadosAtualizados.foto_perfil : (usuario.foto_perfil || null)
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ mensagem: "Erro ao atualizar usuário" });
    }
}

async function deletarUsuario(req, res) {
    try {
        const id = Number(req.params.id);
        if (Number(req.usuario.id) === id) {
            return res.status(400).json({ mensagem: "Você não pode deletar sua própria conta de administrador." });
        }

        const usuario = await usuariosModel.buscarPorId(id);

        if (!usuario) {
            return res.status(404).json({ mensagem: "Usuário não encontrado!" });
        }

        await usuariosModel.excluir(id);

        return res.json({
            mensagem: "Usuário deletado!"
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ mensagem: "Erro ao excluir usuário" });
    }
}

async function redefinirSenha(req, res) {
    try {
        const { email, cpf, novaSenha } = req.body;

        if (!email || !cpf || !novaSenha) {
            return res.status(400).json({ mensagem: "Preencha e-mail, CPF e a nova senha." });
        }

        const usuario = await usuariosModel.buscarPorEmail(String(email).trim().toLowerCase());
        if (!usuario) {
            return res.status(404).json({ mensagem: "Usuário não encontrado com este e-mail." });
        }

        const cpfSalvo = extrairCpfDescriptografado(usuario) || "";
        const cpfSalvoLimpo = String(cpfSalvo).replace(/\D/g, "");
        const cpfInformadoLimpo = String(cpf).replace(/\D/g, "");

        if (cpfSalvoLimpo !== cpfInformadoLimpo) {
            return res.status(401).json({ mensagem: "CPF não confere com o cadastro." });
        }

        const { salt, hash } = await gerarHashSenha(novaSenha);
        await usuariosModel.editar(usuario.id, {
            senha_salt: salt,
            senha_hash: hash
        });

        return res.status(200).json({ mensagem: "Senha redefinida com sucesso!" });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ mensagem: "Erro ao redefinir senha" });
    }
}

module.exports = {
    meuPerfil,
    listarUsuarios,
    pesquisarUsuario,
    atualizarUsuario,
    deletarUsuario,
    redefinirSenha,
    formatarUsuarioResposta,
    buscarTodos: listarUsuarios,
    buscarPorId: pesquisarUsuario,
    editar: atualizarUsuario,
    excluir: deletarUsuario
};
