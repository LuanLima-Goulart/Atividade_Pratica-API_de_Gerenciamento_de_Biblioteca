const express = require("express");
const router = express.Router();
const usuariosController = require("../controllers/usuariosControllers");
const authController = require("../controllers/authController");
const carteiraController = require("../controllers/carteiraControllers");
const autenticacao = require("../middleware/autenticacaoMiddleware");
const { isAdmin } = require("../middleware/autorizacaoMiddleware");

router.get("/me", autenticacao, usuariosController.meuPerfil);
router.post("/login", authController.login);
router.put("/redefinir-senha", usuariosController.redefinirSenha);
router.post("/saldo", autenticacao, carteiraController.adicionarSaldo);
router.post("/", authController.cadastrar);
router.get("/", autenticacao, isAdmin, usuariosController.listarUsuarios);
router.get("/:id", autenticacao, usuariosController.pesquisarUsuario);
router.put("/:id", autenticacao, usuariosController.atualizarUsuario);
router.delete("/:id", autenticacao, isAdmin, usuariosController.deletarUsuario);

module.exports = router;
