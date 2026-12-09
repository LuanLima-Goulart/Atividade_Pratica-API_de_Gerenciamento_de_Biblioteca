const fs = require("fs");
const path = require("path");

const PASTA_MUSICAS = path.resolve(__dirname, "../../../frontend/musicas");
const EXTENSOES_AUDIO = [".mp3", ".wav", ".ogg", ".m4a", ".aac", ".flac", ".webm"];

function listarMusicas(req, res) {
    try {
        if (!fs.existsSync(PASTA_MUSICAS)) {
            fs.mkdirSync(PASTA_MUSICAS, { recursive: true });
        }

        const arquivos = fs.readdirSync(PASTA_MUSICAS);
        const musicas = arquivos
            .filter(arquivo => {
                const ext = path.extname(arquivo).toLowerCase();
                return EXTENSOES_AUDIO.includes(ext);
            })
            .sort((a, b) => a.localeCompare(b, "pt-BR"))
            .map(arquivo => ({
                nome: path.parse(arquivo).name,
                arquivo,
                url: `/musicas/${encodeURIComponent(arquivo)}`
            }));

        return res.json(musicas);
    } catch (error) {
        console.error(error);
        return res.status(500).json({ mensagem: "Erro ao listar músicas." });
    }
}

module.exports = {
    listarMusicas
};
