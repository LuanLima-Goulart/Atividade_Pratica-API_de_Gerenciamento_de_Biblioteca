const express = require("express");
const router = express.Router();
const suporteController = require("../controllers/suporteControllers");
const autenticacao = require("../middleware/autenticacaoMiddleware");
const { isAdmin } = require("../middleware/autorizacaoMiddleware");

router.get("/minhas", autenticacao, suporteController.minhasMensagens);
router.post("/enviar", autenticacao, suporteController.enviarMensagem);
router.get("/admin/conversas", autenticacao, isAdmin, suporteController.listarConversasAdmin);
router.get("/admin/conversas/:usuarioId", autenticacao, isAdmin, suporteController.buscarConversaUsuarioAdmin);
router.post("/admin/responder/:usuarioId", autenticacao, isAdmin, suporteController.responderUsuarioAdmin);

module.exports = router;
