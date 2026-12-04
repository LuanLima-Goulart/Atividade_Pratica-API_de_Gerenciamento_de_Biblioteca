const path = require("path");
const dotenv = require("dotenv");
const cors = require('cors');
dotenv.config({ path: path.resolve(__dirname, "../.env") });
dotenv.config();

const express = require("express");
const app = express();
const PORT = process.env.API_PORT || 3001;

const autoresRoute = require("./routes/autoresRoutes");
const emprestimosRoute = require("./routes/emprestimosRoutes");
const generosRoute = require("./routes/generosRoutes");
const livrosRoute = require("./routes/livrosRoutes");
const usuariosRoute = require("./routes/usuariosRoutes");
const authRoute = require("./routes/authRoutes");

app.use(cors());

app.use(express.json({ limit: "10mb" }));

app.use((req, res, next) => {
    res.header("Access-Control-Allow-Origin", "*");
    res.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
    res.header("Access-Control-Allow-Headers", "Content-Type");
    if (req.method === "OPTIONS") {
        return res.sendStatus(200);
    }
    next();
});

app.use(express.static(path.join(__dirname, "../../frontend")));

app.get("/", (req, res) => {
    res.redirect("/pages/login.html");
});

app.use("/auth", authRoute);
app.use("/autores", autoresRoute);
app.use("/emprestimos", emprestimosRoute);
app.use("/generos", generosRoute);
app.use("/livros", livrosRoute);
app.use("/usuarios", usuariosRoute);

app.listen(PORT, () => {
    console.log(`Servidor rodando em http://localhost:${PORT}`);
});
