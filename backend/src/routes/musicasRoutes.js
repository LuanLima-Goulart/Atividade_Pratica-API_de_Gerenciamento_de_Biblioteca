const express = require("express");
const router = express.Router();
const musicasController = require("../controllers/musicasControllers");

router.get("/", musicasController.listarMusicas);

module.exports = router;
