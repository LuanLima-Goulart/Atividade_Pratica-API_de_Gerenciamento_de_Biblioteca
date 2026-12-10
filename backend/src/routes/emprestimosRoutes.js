const express = require("express");
const router = express.Router();
const emprestimosController = require("../controllers/emprestimosControllers");
const autenticacao = require("../middleware/autenticacaoMiddleware");

router.get("/", autenticacao, emprestimosController.listarEmprestimos);
router.get("/livro/:id", autenticacao, emprestimosController.buscarEmprestimosPorLivro);
router.get("/usuario/:id", autenticacao, emprestimosController.buscarEmprestimosPorUsuario);
router.get("/:id", autenticacao, emprestimosController.pesquisarEmprestimo);
router.post("/", autenticacao, emprestimosController.criarEmprestimo);
router.put("/:id", autenticacao, emprestimosController.atualizarEmprestimo);
router.delete("/:id", autenticacao, emprestimosController.deletarEmprestimo);

module.exports = router;
