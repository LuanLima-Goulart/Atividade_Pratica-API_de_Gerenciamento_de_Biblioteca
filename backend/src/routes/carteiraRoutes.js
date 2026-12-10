const express = require("express");
const router = express.Router();
const carteiraController = require("../controllers/carteiraControllers");
const autenticacao = require("../middleware/autenticacaoMiddleware");

router.post("/adicionar", autenticacao, carteiraController.adicionarSaldo);
router.post("/comprar/:id", autenticacao, carteiraController.comprarLivro);
router.get("/compras", autenticacao, carteiraController.listarCompras);

module.exports = router;
