const express = require("express");
const router = express.Router();
const musicasController = require("../controllers/musicasControllers");
const autenticacao = require("../middleware/autenticacaoMiddleware");
const { isAdmin } = require("../middleware/autorizacaoMiddleware");

router.get("/", musicasController.listarMusicas);
router.post("/admin", autenticacao, isAdmin, musicasController.uploadMusicaAdmin);
router.delete("/admin", autenticacao, isAdmin, musicasController.deletarMusicaAdmin);
router.delete("/admin/:arquivo", autenticacao, isAdmin, musicasController.deletarMusicaAdmin);
router.post("/solicitar", autenticacao, musicasController.solicitarMusica);
router.get("/minhas-solicitacoes", autenticacao, musicasController.minhasSolicitacoesMusicas);
router.get("/solicitacoes", autenticacao, isAdmin, musicasController.listarSolicitacoesMusicas);
router.get("/solicitacoes/:id/audio", autenticacao.autenticarComQuery, isAdmin, musicasController.streamMusicaSolicitada);
router.post("/solicitacoes/:id/aprovar", autenticacao, isAdmin, musicasController.aprovarSolicitacaoMusica);
router.post("/solicitacoes/:id/recusar", autenticacao, isAdmin, musicasController.recusarSolicitacaoMusica);

module.exports = router;
