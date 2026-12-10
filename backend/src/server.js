const path = require("path");
const dotenv = require("dotenv");
const cors = require("cors");
dotenv.config({ path: path.resolve(__dirname, "../.env") });
dotenv.config();

const express = require("express");
const app = express();
const PORT = process.env.API_PORT || 3001;

const { inicializarBanco } = require("./config/initDb");
const protegerArquivosLivro = require("./middleware/protegerArquivosLivroMiddleware");

const autoresRoute = require("./routes/autoresRoutes");
const emprestimosRoute = require("./routes/emprestimosRoutes");
const generosRoute = require("./routes/generosRoutes");
const livrosRoute = require("./routes/livrosRoutes");
const usuariosRoute = require("./routes/usuariosRoutes");
const authRoute = require("./routes/authRoutes");
const musicasRoute = require("./routes/musicasRoutes");
const carteiraRoute = require("./routes/carteiraRoutes");
const notificacoesRoute = require("./routes/notificacoesRoutes");
const suporteRoute = require("./routes/suporteRoutes");
const adminRoute = require("./routes/adminRoutes");

app.use(cors());

app.use(express.json({ limit: "100mb" }));

const pastaUploads = path.join(__dirname, "../uploads");
app.use("/uploads/musicas_pendentes", (req, res) => {
    return res.status(403).json({ mensagem: "Acesso negado." });
});
app.use("/uploads/livros", protegerArquivosLivro, express.static(path.join(pastaUploads, "livros")));
app.use("/uploads/documentos", protegerArquivosLivro, express.static(path.join(pastaUploads, "documentos")));
app.use("/uploads/capas", express.static(path.join(pastaUploads, "capas")));
app.use("/uploads/perfis", express.static(path.join(pastaUploads, "perfis")));
app.use("/uploads/generos", express.static(path.join(pastaUploads, "generos")));

app.use("/musicas", musicasRoute);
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
app.use("/carteira", carteiraRoute);
app.use("/notificacoes", notificacoesRoute);
app.use("/suporte", suporteRoute);
app.use("/admin", adminRoute);

inicializarBanco();

app.listen(PORT, () => {
    console.log(`Servidor rodando em http://localhost:${PORT}`);
});
