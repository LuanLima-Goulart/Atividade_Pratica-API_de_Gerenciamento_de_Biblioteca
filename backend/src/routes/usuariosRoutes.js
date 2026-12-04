const express = require("express");
const router = express.Router();
const usuariosController = require("../controllers/usuariosControllers");
const authController = require("../controllers/authController");

router.get("/", usuariosController.listarUsuarios);
router.post("/login", authController.login);
router.put("/redefinir-senha", usuariosController.redefinirSenha);
router.get("/:id", usuariosController.pesquisarUsuario);
router.post("/", authController.cadastrar);
router.put("/:id", usuariosController.atualizarUsuario);
router.delete("/:id", usuariosController.deletarUsuario);

module.exports = router;