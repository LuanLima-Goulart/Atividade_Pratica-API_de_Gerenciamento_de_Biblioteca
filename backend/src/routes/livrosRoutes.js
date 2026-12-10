const express = require("express");
const router = express.Router();
const livrosController = require("../controllers/livrosControllers");
const carteiraController = require("../controllers/carteiraControllers");
const autenticacao = require("../middleware/autenticacaoMiddleware");
const { isAdmin } = require("../middleware/autorizacaoMiddleware");

router.get("/", autenticacao, livrosController.listarLivros);
router.get("/autor/:id", autenticacao, livrosController.buscarLivrosPorAutor);
router.get("/usuario/:id", autenticacao, livrosController.buscarLivrosPorUsuario);
router.get("/:id/emprestimos", autenticacao, livrosController.buscarEmprestimosPorLivro);
router.get("/:id/ler", autenticacao, livrosController.lerLivro);
router.post("/:id/comprar", autenticacao, carteiraController.comprarLivro);
router.patch("/:id/classificacao", autenticacao, isAdmin, livrosController.atualizarClassificacao);
router.put("/:id/classificacao", autenticacao, isAdmin, livrosController.atualizarClassificacao);
router.patch("/:id/generos", autenticacao, livrosController.atualizarGenerosLivro);
router.get("/:id", autenticacao, livrosController.pesquisarLivro);
router.post("/", autenticacao, livrosController.criarLivro);
router.put("/:id", autenticacao, livrosController.atualizarLivro);
router.delete("/:id", autenticacao, livrosController.deletarLivro);

module.exports = router;
