const path = require("path");
const dotenv = require("dotenv");
dotenv.config({ path: path.resolve(__dirname, "../../.env") });
dotenv.config();

const jwt = require("jsonwebtoken");
const usuariosModel = require("../models/usuariosModels");

async function validarToken(token) {
    const dadosToken = jwt.verify(
        token,
        process.env.JWT_SECRET,
        {
            algorithms: ["HS256"]
        }
    );

    const usuario = await usuariosModel.buscarPorId(Number(dadosToken.sub));
    if (!usuario) {
        return null;
    }

    return {
        id: usuario.id,
        tipo: usuario.tipo || "usuario",
        nome_completo: usuario.nome_completo,
        email: usuario.email,
        saldo: Number(usuario.saldo || 0)
    };
}

async function autenticar(req, res, next) {
    try {
        const authorization = req.headers.authorization;

        if (!authorization) {
            return res.status(401).json({
                mensagem: "Acesso não autorizado. Token não informado.",
                erro: "Acesso não autorizado. Token não informado"
            });
        }

        const partes = authorization.split(" ");
        const token = partes.length === 2 ? partes[1] : partes[0];

        if (!token) {
            return res.status(401).json({
                mensagem: "Token não informado.",
                erro: "Token não informado"
            });
        }

        const usuario = await validarToken(token);
        if (!usuario) {
            return res.status(401).json({
                mensagem: "Usuário não encontrado.",
                erro: "Usuário não encontrado"
            });
        }

        req.usuario = usuario;
        next();
    } catch (erro) {
        if (erro.name === "TokenExpiredError" || erro.name === "JsonWebTokenError") {
            return res.status(401).json({
                mensagem: "Token inválido ou expirado.",
                erro: "Token inválido ou expirado"
            });
        }

        console.error("Erro interno na autenticação:\n", erro);
        return res.status(500).json({
            mensagem: "Erro interno na autenticação.",
            erro: "Erro interno na autenticação"
        });
    }
}

async function autenticarComQuery(req, res, next) {
    try {
        const authorization = req.headers.authorization;
        let token = "";

        if (authorization) {
            const partes = authorization.split(" ");
            token = partes.length === 2 ? partes[1] : partes[0];
        } else if (req.query && req.query.token) {
            token = String(req.query.token);
        }

        if (!token) {
            return res.status(401).json({ mensagem: "Acesso não autorizado." });
        }

        const usuario = await validarToken(token);
        if (!usuario) {
            return res.status(401).json({ mensagem: "Usuário não encontrado." });
        }

        req.usuario = usuario;
        next();
    } catch (erro) {
        if (erro.name === "TokenExpiredError" || erro.name === "JsonWebTokenError") {
            return res.status(401).json({ mensagem: "Token inválido ou expirado." });
        }
        return res.status(500).json({ mensagem: "Erro interno na autenticação." });
    }
}

autenticar.autenticarComQuery = autenticarComQuery;
autenticar.validarToken = validarToken;

module.exports = autenticar;
