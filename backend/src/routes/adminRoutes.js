const express = require("express");
const router = express.Router();
const adminController = require("../controllers/adminControllers");
const livrosController = require("../controllers/livrosControllers");
const autenticacao = require("../middleware/autenticacaoMiddleware");
const { isAdmin } = require("../middleware/autorizacaoMiddleware");

router.get("/users", autenticacao, isAdmin, adminController.listarUsuariosAdmin);
router.get("/users/:id", autenticacao, isAdmin, adminController.detalhesUsuarioAdmin);
router.delete("/users/:id", autenticacao, isAdmin, adminController.deletarUsuarioAdmin);
router.patch("/livros/:id/classificacao", autenticacao, isAdmin, livrosController.atualizarClassificacao);
router.delete("/livros/:id", autenticacao, isAdmin, livrosController.deletarLivroAdmin);

module.exports = router;
