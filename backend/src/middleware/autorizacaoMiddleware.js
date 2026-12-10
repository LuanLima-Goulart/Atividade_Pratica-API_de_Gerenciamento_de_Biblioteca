function autorizacao(...tiposPermitidos) {
    return (req, res, next) => {
        if (!req.usuario || !tiposPermitidos.includes(req.usuario.tipo)) {
            return res.status(403).json({
                mensagem: "Você não possui permissão para realizar esta operação.",
                erro: "Você não possui permissão para realizar esta operação"
            });
        }

        next();
    };
}

const isAdmin = autorizacao("admin");

autorizacao.isAdmin = isAdmin;

module.exports = autorizacao;
