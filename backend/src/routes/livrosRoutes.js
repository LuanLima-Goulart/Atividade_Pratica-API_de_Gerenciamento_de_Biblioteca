const express = require("express");
const router = express.Router();
const livrosController = require("../controllers/livrosControllers");
const autenticacao = require("../middleware/autenticacaoMiddleware");
const autorizacao = require("../middleware/autorizacaoMiddleware");

router.get("/", autenticacao, livrosController.listarLivros);
router.get("/autor/:id", autenticacao, livrosController.buscarLivrosPorAutor);
router.get("/usuario/:id", autenticacao, livrosController.buscarLivrosPorUsuario);
router.get("/:id/emprestimos", autenticacao, livrosController.buscarEmprestimosPorLivro);
router.get("/:id", autenticacao, livrosController.pesquisarLivro);
router.post("/", autenticacao, livrosController.criarLivro);
router.put("/:id", autenticacao, livrosController.atualizarLivro);
router.delete("/:id", autenticacao, livrosController.deletarLivro);

module.exports = router;