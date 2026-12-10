const jwt = require("jsonwebtoken");
const usuariosModel = require("../models/usuariosModels");
const { criptografar, extrairCpfDescriptografado } = require("../utils/crypto/criptografia");
const { gerarHashSenha, verificarHashSenha } = require("../utils/crypto/hash");

async function cadastrar(req, res) {
    try {
        const {
            cpf,
            nome_completo,
            nomeCompleto,
            data_nascimento,
            dataNascimento,
            dataAniversario,
            email,
            telefone,
            senha
        } = req.body;

        const nome = nome_completo || nomeCompleto;
        const dataNasc = data_nascimento || dataNascimento || dataAniversario;

        const telefoneNumerico = typeof telefone === "string" ? telefone.replace(/\D/g, "") : telefone;

        if (!nome || !cpf || !dataNasc || !email || !telefoneNumerico) {
            return res.status(400).json({
                mensagem: "Todos os campos obrigatórios devem ser preenchidos."
            });
        }

        const emailLimpo = String(email).trim().toLowerCase();
        const emailExistente = await usuariosModel.buscarPorEmail(emailLimpo);
        if (emailExistente) {
            return res.status(409).json({ mensagem: "Já existe um usuário cadastrado com este e-mail." });
        }

        const telefoneExistente = await usuariosModel.buscarPorTelefone(telefoneNumerico);
        if (telefoneExistente) {
            return res.status(409).json({ mensagem: "Já existe um usuário cadastrado com este telefone." });
        }

        const senhaEfetiva = senha || "123456";
        const { salt, hash } = await gerarHashSenha(senhaEfetiva);

        const { iv: cpfIV, tag: cpfTag, valorCriptografado: cpfCriptografado } = criptografar(cpf);

        const novoUsuario = await usuariosModel.criar({
            cpf: cpfCriptografado,
            cpf_iv: cpfIV,
            cpfIv: cpfIV,
            cpf_tag: cpfTag,
            cpfTag: cpfTag,
            nome_completo: nome.trim(),
            nomeCompleto: nome.trim(),
            data_nascimento: dataNasc,
            dataAniversario: dataNasc,
            email: emailLimpo,
            telefone: telefoneNumerico,
            senha_hash: hash,
            senhaHash: hash,
            senha_salt: salt,
            senhaSalt: salt
        });

        const token = process.env.JWT_SECRET
            ? jwt.sign(
                { tipo: "usuario" },
                process.env.JWT_SECRET,
                {
                    subject: String(novoUsuario.id),
                    expiresIn: process.env.JWT_EXPIRES_IN || "8h"
                }
            )
            : null;

        return res.status(201).json({
            mensagem: "Usuário criado com sucesso",
            token,
            usuario: {
                ...novoUsuario,
                cpf: String(cpf).trim(),
                tipo: "usuario",
                saldo: 0
            }
        });
    } catch (error) {
        console.error(error);

        if (error.code === "ECONNREFUSED" || error.code === "PROTOCOL_CONNECTION_LOST") {
            return res.status(503).json({
                mensagem: "Banco de dados desligado. Inicie o MySQL no XAMPP."
            });
        }

        if (error.code == "ER_DUP_ENTRY") {
            return res.status(409).json({
                mensagem: "E-mail ou telefone já cadastrados",
                error: "E-mail ou telefone já cadastrados"
            });
        }

        return res.status(500).json({ mensagem: "Erro ao criar usuário" });
    }
}

async function login(req, res) {
    try {
        const { email, senha } = req.body;

        if (!email || !senha) {
            return res.status(400).json({ mensagem: "Preencha o e-mail e a senha." });
        }

        const usuario = await usuariosModel.buscarPorEmail(String(email).trim().toLowerCase());
        if (!usuario) {
            return res.status(401).json({ mensagem: "E-mail ou senha inválidos." });
        }

        const senhaValida = await verificarHashSenha(senha, {
            saltArmazenado: usuario.senha_salt,
            hashSenhaArmazenado: usuario.senha_hash
        });

        if (!senhaValida) {
            return res.status(401).json({ mensagem: "E-mail ou senha inválidos." });
        }

        if (!process.env.JWT_SECRET) {
            return res.status(500).json({ mensagem: "JWT_SECRET não configurado no arquivo .env." });
        }

        const tipoUsuario = usuario.tipo || "usuario";

        const token = jwt.sign(
            { tipo: tipoUsuario },
            process.env.JWT_SECRET,
            {
                subject: String(usuario.id),
                expiresIn: process.env.JWT_EXPIRES_IN || "8h"
            }
        );

        const cpf = extrairCpfDescriptografado(usuario);

        return res.status(200).json({
            mensagem: "Login realizado com sucesso!",
            token,
            usuario: {
                id: usuario.id,
                nome_completo: usuario.nome_completo,
                cpf: cpf,
                data_nascimento: usuario.data_nascimento,
                email: usuario.email,
                telefone: usuario.telefone,
                tipo: tipoUsuario,
                saldo: Number(usuario.saldo || 0),
                foto_perfil: usuario.foto_perfil || null
            }
        });
    } catch (error) {
        console.error(error);

        if (error.code === "ECONNREFUSED" || error.code === "PROTOCOL_CONNECTION_LOST") {
            return res.status(503).json({
                mensagem: "Banco de dados desligado. Inicie o MySQL no XAMPP."
            });
        }

        return res.status(500).json({ mensagem: "Erro ao fazer login" });
    }
}

module.exports = {
    cadastrar,
    login
};
