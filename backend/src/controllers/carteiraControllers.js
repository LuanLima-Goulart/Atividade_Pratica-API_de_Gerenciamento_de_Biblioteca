const usuariosModel = require("../models/usuariosModels");
const comprasModel = require("../models/comprasModels");

async function adicionarSaldo(req, res) {
    try {
        const valor = Number(req.body.valor);

        if (!Number.isFinite(valor) || valor <= 0) {
            return res.status(400).json({ mensagem: "Informe um valor válido maior que zero." });
        }

        if (valor > 1000000) {
            return res.status(400).json({ mensagem: "O valor máximo por recarga é R$ 1.000.000,00." });
        }

        const valorArredondado = Number(valor.toFixed(2));
        const novoSaldo = await usuariosModel.adicionarSaldo(req.usuario.id, valorArredondado);

        return res.status(200).json({
            mensagem: `R$ ${valorArredondado.toFixed(2)} adicionados à sua carteira!`,
            saldo: novoSaldo
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ mensagem: "Erro ao adicionar saldo." });
    }
}

async function comprarLivro(req, res) {
    try {
        const livroId = Number(req.params.id || req.body.livro_id || req.body.livros_id);
        if (!livroId || isNaN(livroId)) {
            return res.status(400).json({ mensagem: "Livro inválido." });
        }

        const resultado = await comprasModel.comprarLivroTransacao(req.usuario.id, livroId);

        return res.status(resultado.status).json(resultado);
    } catch (error) {
        console.error(error);
        return res.status(500).json({ mensagem: "Erro ao processar compra do livro." });
    }
}

async function listarCompras(req, res) {
    try {
        const compras = await comprasModel.buscarLivrosComprados(req.usuario.id);
        const formatadas = compras.map(item => ({
            ...item,
            preco: Number(item.preco || 0),
            valor_pago: Number(item.valor_pago || 0),
            comprado: true,
            possui_acesso: true
        }));
        return res.json(formatadas);
    } catch (error) {
        console.error(error);
        return res.status(500).json({ mensagem: "Erro ao buscar livros comprados." });
    }
}

module.exports = {
    adicionarSaldo,
    comprarLivro,
    listarCompras
};
