const listaEmprestimo = require("../models/emprestimosModels");
const livrosModel = require("../models/livrosModels");
const comprasModel = require("../models/comprasModels");

const listarEmprestimos = async (req, res) => {
    try {
        const emprestimos = req.usuario.tipo === "admin"
            ? await listaEmprestimo.buscarTodos()
            : await listaEmprestimo.buscarPorUsuario(req.usuario.id);
        res.json(emprestimos);
    } catch (error) {
        console.error(error);
        res.status(500).json({ mensagem: "Erro ao buscar empréstimos." });
    }
};

const pesquisarEmprestimo = async (req, res) => {
    try {
        const id = req.params.id;
        const emprestimo = await listaEmprestimo.buscarId(id);

        if (!emprestimo) {
            return res.status(404).json({
                mensagem: "Empréstimo não encontrado!"
            });
        }

        if (req.usuario.tipo !== "admin" && Number(emprestimo.usuarios_id) !== Number(req.usuario.id)) {
            return res.status(403).json({ mensagem: "Acesso negado." });
        }

        res.json(emprestimo);
    } catch (error) {
        console.error(error);
        res.status(500).json({ mensagem: "Erro ao buscar empréstimo." });
    }
};

const criarEmprestimo = async (req, res) => {
    try {
        const { data_emprestimo, data_devolucao, livros_id } = req.body;
        const usuarioId = req.usuario.id;

        const livro = await livrosModel.buscarId(livros_id);
        if (!livro) {
            return res.status(404).json({ mensagem: "Livro não encontrado." });
        }

        const ehAdmin = req.usuario.tipo === "admin";
        const ehAutor = livro.criado_por && Number(livro.criado_por) === Number(usuarioId);
        const comprou = await comprasModel.verificarCompra(usuarioId, livro.id);

        if (!ehAdmin && !ehAutor && !comprou) {
            return res.status(403).json({
                mensagem: "Acesso negado. Compre este livro antes de adicioná-lo em 'Lendo'."
            });
        }

        const existente = await listaEmprestimo.buscarPorUsuarioELivro(usuarioId, livro.id);
        if (existente) {
            return res.status(200).json(existente);
        }

        const novoEmprestimo = await listaEmprestimo.criar(data_emprestimo, data_devolucao, usuarioId, livro.id);

        res.status(201).json(novoEmprestimo);
    } catch (error) {
        console.error(error);
        res.status(500).json({ mensagem: "Erro ao criar empréstimo." });
    }
};

const atualizarEmprestimo = async (req, res) => {
    try {
        const id = req.params.id;
        const { data_emprestimo, data_devolucao, usuarios_id, livros_id } = req.body;
        const emprestimo = await listaEmprestimo.buscarId(id);

        if (!emprestimo) {
            return res.status(404).json({
                mensagem: "Empréstimo não encontrado!"
            });
        }

        if (req.usuario.tipo !== "admin" && Number(emprestimo.usuarios_id) !== Number(req.usuario.id)) {
            return res.status(403).json({ mensagem: "Acesso negado." });
        }

        const emprestimoAtualizado = await listaEmprestimo.editar(id, data_emprestimo, data_devolucao, usuarios_id, livros_id);
        res.json(emprestimoAtualizado);
    } catch (error) {
        console.error(error);
        res.status(500).json({ mensagem: "Erro ao atualizar empréstimo." });
    }
};

const deletarEmprestimo = async (req, res) => {
    try {
        const id = req.params.id;
        const emprestimoDeletar = await listaEmprestimo.buscarId(id);

        if (!emprestimoDeletar) {
            return res.status(404).json({
                mensagem: "Empréstimo não encontrado!"
            });
        }

        if (req.usuario.tipo !== "admin" && Number(emprestimoDeletar.usuarios_id) !== Number(req.usuario.id)) {
            return res.status(403).json({ mensagem: "Acesso negado." });
        }

        await listaEmprestimo.deletar(id);

        res.json({
            mensagem: "Empréstimo deletado!"
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ mensagem: "Erro ao deletar empréstimo." });
    }
};

const buscarEmprestimosPorLivro = async (req, res) => {
    try {
        const livroId = req.params.id || req.params.livroId;
        const emprestimos = await listaEmprestimo.buscarPorLivro(livroId);

        res.json(emprestimos);
    } catch (error) {
        console.error(error);
        res.status(500).json({ mensagem: "Erro ao buscar empréstimos do livro." });
    }
};

const buscarEmprestimosPorUsuario = async (req, res) => {
    try {
        const usuarioId = Number(req.params.id);
        if (req.usuario.tipo !== "admin" && Number(req.usuario.id) !== usuarioId) {
            return res.status(403).json({ mensagem: "Acesso negado." });
        }

        const emprestimos = await listaEmprestimo.buscarPorUsuario(usuarioId);

        res.json(emprestimos);
    } catch (error) {
        console.error(error);
        res.status(500).json({ mensagem: "Erro ao buscar empréstimos do usuário." });
    }
};

module.exports = {
    listarEmprestimos,
    pesquisarEmprestimo,
    criarEmprestimo,
    atualizarEmprestimo,
    deletarEmprestimo,
    buscarEmprestimosPorLivro,
    buscarEmprestimosPorUsuario
};
