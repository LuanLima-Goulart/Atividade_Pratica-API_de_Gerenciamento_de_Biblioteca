const express = require("express");
const router = express.Router();
const generosController = require("../controllers/generosControllers");
const autenticacao = require("../middleware/autenticacaoMiddleware");
const { isAdmin } = require("../middleware/autorizacaoMiddleware");

router.get("/", generosController.listarGeneros);
router.get("/minhas-solicitacoes", autenticacao, generosController.minhasSolicitacoesGeneros);
router.get("/solicitacoes", autenticacao, isAdmin, generosController.listarSolicitacoesGeneros);
router.post("/solicitar", autenticacao, generosController.solicitarGenero);
router.post("/solicitacoes/:id/aprovar", autenticacao, isAdmin, generosController.aprovarSolicitacaoGenero);
router.post("/solicitacoes/:id/recusar", autenticacao, isAdmin, generosController.recusarSolicitacaoGenero);
router.get("/:id", generosController.pesquisarGenero);
router.post("/", autenticacao, isAdmin, generosController.criarGenero);
router.put("/:id", autenticacao, isAdmin, generosController.atualizarGenero);
router.delete("/:id", autenticacao, isAdmin, generosController.deletarGenero);

module.exports = router;
