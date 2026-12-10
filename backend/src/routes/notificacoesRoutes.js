const express = require("express");
const router = express.Router();
const notificacoesController = require("../controllers/notificacoesControllers");
const autenticacao = require("../middleware/autenticacaoMiddleware");

router.get("/", autenticacao, notificacoesController.listarNotificacoes);
router.patch("/ler-todas", autenticacao, notificacoesController.marcarTodasComoLidas);
router.patch("/:id/lida", autenticacao, notificacoesController.marcarComoLida);

module.exports = router;
