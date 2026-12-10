const fs = require("fs");
const path = require("path");
const db = require("../config/db");
const { validarToken } = require("./autenticacaoMiddleware");

const PASTA_UPLOADS = path.resolve(__dirname, "../../uploads");

async function protegerArquivosLivro(req, res, next) {
    try {
        let token = "";
        if (req.headers.authorization) {
            const partes = req.headers.authorization.split(" ");
            token = partes.length === 2 ? partes[1] : partes[0];
        } else if (req.query && req.query.token) {
            token = String(req.query.token);
        }

        if (!token) {
            return res.status(401).json({ mensagem: "Acesso negado. Faça login para acessar este conteúdo." });
        }

        const usuario = await validarToken(token);
        if (!usuario) {
            return res.status(401).json({ mensagem: "Sessão inválida." });
        }

        if (usuario.tipo === "admin") {
            req.usuario = usuario;
            return next();
        }

        const caminhoRelativo = `/uploads${req.baseUrl.replace(/^\/uploads/, "")}${req.path}`;
        const nomeArquivo = req.path.split("/").filter(Boolean).pop();

        const [livros] = await db.query(
            `SELECT l.id, l.criado_por, c.id AS compra_id
             FROM Livros l
             LEFT JOIN Compras c ON c.livros_id = l.id AND c.usuarios_id = ?
             WHERE l.conteudo LIKE ? OR l.conteudo LIKE ?
             LIMIT 5;`,
            [usuario.id, `%${caminhoRelativo}%`, `%${nomeArquivo}%`]
        );

        let possuiAcesso = livros.some(l =>
            Number(l.criado_por) === Number(usuario.id) || Boolean(l.compra_id)
        );

        if (!possuiAcesso && req.query && req.query.livroId) {
            const livroId = Number(req.query.livroId);
            const [especifico] = await db.query(
                `SELECT l.id, l.criado_por, l.conteudo, c.id AS compra_id
                 FROM Livros l
                 LEFT JOIN Compras c ON c.livros_id = l.id AND c.usuarios_id = ?
                 WHERE l.id = ?
                 LIMIT 1;`,
                [usuario.id, livroId]
            );
            if (especifico.length > 0) {
                const l = especifico[0];
                const temDireito = Number(l.criado_por) === Number(usuario.id) || Boolean(l.compra_id);
                if (temDireito && l.conteudo) {
                    if (l.conteudo.includes(nomeArquivo)) {
                        possuiAcesso = true;
                    } else {
                        try {
                            const parsed = JSON.parse(l.conteudo);
                            if (parsed && parsed.blocosUrl) {
                                const caminhoJson = path.join(PASTA_UPLOADS, parsed.blocosUrl.replace(/^\/uploads\//, ""));
                                if (fs.existsSync(caminhoJson)) {
                                    const conteudoJson = fs.readFileSync(caminhoJson, "utf8");
                                    if (conteudoJson.includes(nomeArquivo)) {
                                        possuiAcesso = true;
                                    }
                                }
                            }
                        } catch (erro) {
                            possuiAcesso = false;
                        }
                    }
                }
            }
        }

        if (!possuiAcesso) {
            return res.status(403).json({ mensagem: "Acesso negado. Compre o livro para acessar este conteúdo." });
        }

        req.usuario = usuario;
        return next();
    } catch (erro) {
        return res.status(401).json({ mensagem: "Token inválido ou expirado." });
    }
}

module.exports = protegerArquivosLivro;
