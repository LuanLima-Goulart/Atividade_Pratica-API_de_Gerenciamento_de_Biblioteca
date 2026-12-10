const fs = require("fs");
const path = require("path");
const solicitacoesMusicasModel = require("../models/solicitacoesMusicasModels");
const notificacoesModel = require("../models/notificacoesModels");
const { decodificarDataUrl, garantirPasta } = require("../utils/documentos");

const PASTA_MUSICAS = path.resolve(__dirname, "../../../frontend/musicas");
const PASTA_MUSICAS_PENDENTES = path.resolve(__dirname, "../../uploads/musicas_pendentes");
const EXTENSOES_AUDIO = [".mp3", ".wav", ".ogg", ".m4a", ".aac", ".flac", ".webm"];

const MIME_POR_EXTENSAO = {
    ".mp3": "audio/mpeg",
    ".wav": "audio/wav",
    ".ogg": "audio/ogg",
    ".m4a": "audio/mp4",
    ".aac": "audio/aac",
    ".flac": "audio/flac",
    ".webm": "audio/webm"
};

function limparNomeArquivo(nome) {
    return String(nome || "musica")
        .replace(/[<>:"/\\|?*\x00-\x1F]/g, "")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 120) || "musica";
}

function extrairExtensaoAudio(nomeArquivo, mime) {
    const extNome = nomeArquivo ? path.extname(String(nomeArquivo)).toLowerCase() : "";
    if (EXTENSOES_AUDIO.includes(extNome)) {
        return extNome;
    }

    const mapaMime = {
        "audio/mpeg": ".mp3",
        "audio/mp3": ".mp3",
        "audio/wav": ".wav",
        "audio/x-wav": ".wav",
        "audio/ogg": ".ogg",
        "audio/mp4": ".m4a",
        "audio/x-m4a": ".m4a",
        "audio/aac": ".aac",
        "audio/flac": ".flac",
        "audio/webm": ".webm"
    };

    return mapaMime[mime] || "";
}

function gerarNomeUnicoNaPasta(pasta, nomeBase, ext) {
    let candidato = `${nomeBase}${ext}`;
    let contador = 1;
    while (fs.existsSync(path.join(pasta, candidato))) {
        candidato = `${nomeBase} (${contador})${ext}`;
        contador++;
    }
    return candidato;
}

function listarMusicas(req, res) {
    try {
        garantirPasta(PASTA_MUSICAS);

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

async function uploadMusicaAdmin(req, res) {
    try {
        const { titulo, nome_arquivo, arquivo_base64 } = req.body;

        if (!arquivo_base64) {
            return res.status(400).json({ mensagem: "Envie um arquivo de áudio." });
        }

        const decodificado = decodificarDataUrl(arquivo_base64);
        if (!decodificado) {
            return res.status(400).json({ mensagem: "Arquivo de áudio inválido." });
        }

        const ext = extrairExtensaoAudio(nome_arquivo, decodificado.mime);
        if (!ext) {
            return res.status(400).json({ mensagem: "Formato de áudio não suportado. Use MP3, WAV, OGG, M4A, AAC, FLAC ou WEBM." });
        }

        garantirPasta(PASTA_MUSICAS);

        const tituloBase = limparNomeArquivo(titulo || (nome_arquivo ? path.parse(nome_arquivo).name : "musica"));
        const nomeFinal = gerarNomeUnicoNaPasta(PASTA_MUSICAS, tituloBase, ext);
        const caminhoFinal = path.join(PASTA_MUSICAS, nomeFinal);

        fs.writeFileSync(caminhoFinal, decodificado.buffer);

        return res.status(201).json({
            mensagem: "Música adicionada à biblioteca com sucesso!",
            musica: {
                nome: path.parse(nomeFinal).name,
                arquivo: nomeFinal,
                url: `/musicas/${encodeURIComponent(nomeFinal)}`
            }
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ mensagem: "Erro ao enviar música." });
    }
}

async function solicitarMusica(req, res) {
    try {
        const { titulo, nome_arquivo, arquivo_base64 } = req.body;

        if (!titulo || !String(titulo).trim()) {
            return res.status(400).json({ mensagem: "Informe o título da música." });
        }

        if (!arquivo_base64) {
            return res.status(400).json({ mensagem: "Selecione um arquivo de áudio para enviar." });
        }

        const decodificado = decodificarDataUrl(arquivo_base64);
        if (!decodificado) {
            return res.status(400).json({ mensagem: "Arquivo de áudio inválido." });
        }

        const ext = extrairExtensaoAudio(nome_arquivo, decodificado.mime);
        if (!ext) {
            return res.status(400).json({ mensagem: "Formato de áudio não suportado. Use MP3, WAV, OGG, M4A, AAC, FLAC ou WEBM." });
        }

        garantirPasta(PASTA_MUSICAS_PENDENTES);

        const nomeArquivoTemp = `pendente_${req.usuario.id}_${Date.now()}_${Math.floor(Math.random() * 100000)}${ext}`;
        const caminhoFisico = path.join(PASTA_MUSICAS_PENDENTES, nomeArquivoTemp);

        fs.writeFileSync(caminhoFisico, decodificado.buffer);

        const solicitacao = await solicitacoesMusicasModel.criar({
            usuarios_id: req.usuario.id,
            titulo: String(titulo).trim(),
            nome_arquivo: nome_arquivo || nomeArquivoTemp,
            caminho_arquivo: nomeArquivoTemp
        });

        return res.status(201).json({
            mensagem: "Solicitação de música enviada para análise do administrador!",
            solicitacao
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ mensagem: "Erro ao enviar solicitação de música." });
    }
}

async function minhasSolicitacoesMusicas(req, res) {
    try {
        const lista = await solicitacoesMusicasModel.buscarPorUsuario(req.usuario.id);
        return res.json(lista);
    } catch (error) {
        console.error(error);
        return res.status(500).json({ mensagem: "Erro ao buscar suas solicitações de músicas." });
    }
}

async function listarSolicitacoesMusicas(req, res) {
    try {
        const lista = await solicitacoesMusicasModel.buscarTodas();
        return res.json(lista);
    } catch (error) {
        console.error(error);
        return res.status(500).json({ mensagem: "Erro ao buscar solicitações de músicas." });
    }
}

async function streamMusicaSolicitada(req, res) {
    try {
        const id = Number(req.params.id);
        const solicitacao = await solicitacoesMusicasModel.buscarPorId(id);

        if (!solicitacao || !solicitacao.caminho_arquivo) {
            return res.status(404).json({ mensagem: "Arquivo de áudio não encontrado." });
        }

        const nomeSeguro = path.basename(solicitacao.caminho_arquivo);
        const caminhoFisico = solicitacao.status === "aprovada"
            ? path.join(PASTA_MUSICAS, nomeSeguro)
            : path.join(PASTA_MUSICAS_PENDENTES, nomeSeguro);

        if (!fs.existsSync(caminhoFisico)) {
            return res.status(404).json({ mensagem: "Arquivo de áudio não encontrado no disco." });
        }

        const ext = path.extname(caminhoFisico).toLowerCase();
        const contentType = MIME_POR_EXTENSAO[ext] || "application/octet-stream";
        const stat = fs.statSync(caminhoFisico);
        const tamanho = stat.size;
        const range = req.headers.range;

        if (range) {
            const partes = range.replace(/bytes=/, "").split("-");
            const inicio = parseInt(partes[0], 10);
            const fim = partes[1] ? parseInt(partes[1], 10) : tamanho - 1;
            const chunkSize = (fim - inicio) + 1;

            res.writeHead(206, {
                "Content-Range": `bytes ${inicio}-${fim}/${tamanho}`,
                "Accept-Ranges": "bytes",
                "Content-Length": chunkSize,
                "Content-Type": contentType
            });

            fs.createReadStream(caminhoFisico, { start: inicio, end: fim }).pipe(res);
            return;
        }

        res.writeHead(200, {
            "Content-Length": tamanho,
            "Content-Type": contentType,
            "Accept-Ranges": "bytes"
        });
        fs.createReadStream(caminhoFisico).pipe(res);
    } catch (error) {
        console.error(error);
        return res.status(500).json({ mensagem: "Erro ao reproduzir música solicitada." });
    }
}

async function aprovarSolicitacaoMusica(req, res) {
    try {
        const id = Number(req.params.id);
        const solicitacao = await solicitacoesMusicasModel.buscarPorId(id);

        if (!solicitacao) {
            return res.status(404).json({ mensagem: "Solicitação não encontrada." });
        }

        if (solicitacao.status !== "pendente") {
            return res.status(400).json({ mensagem: "Esta solicitação já foi analisada." });
        }

        const nomePendente = path.basename(solicitacao.caminho_arquivo || "");
        const caminhoOrigem = path.join(PASTA_MUSICAS_PENDENTES, nomePendente);

        if (!nomePendente || !fs.existsSync(caminhoOrigem)) {
            return res.status(404).json({ mensagem: "Arquivo de áudio pendente não encontrado no servidor." });
        }

        garantirPasta(PASTA_MUSICAS);

        const ext = path.extname(nomePendente).toLowerCase() || ".mp3";
        const tituloBase = limparNomeArquivo(solicitacao.titulo);
        const nomeFinal = gerarNomeUnicoNaPasta(PASTA_MUSICAS, tituloBase, ext);
        const caminhoDestino = path.join(PASTA_MUSICAS, nomeFinal);

        fs.copyFileSync(caminhoOrigem, caminhoDestino);
        fs.unlinkSync(caminhoOrigem);

        const atualizada = await solicitacoesMusicasModel.atualizarStatus(id, "aprovada", nomeFinal);

        if (solicitacao.usuarios_id) {
            await notificacoesModel.criar(
                solicitacao.usuarios_id,
                "Música aprovada!",
                `Sua música "${solicitacao.titulo}" foi aprovada pelo administrador e já está disponível na biblioteca!`
            );
        }

        return res.json({
            mensagem: "Música aprovada e publicada na biblioteca!",
            solicitacao: atualizada
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ mensagem: "Erro ao aprovar música." });
    }
}

async function recusarSolicitacaoMusica(req, res) {
    try {
        const id = Number(req.params.id);
        const solicitacao = await solicitacoesMusicasModel.buscarPorId(id);

        if (!solicitacao) {
            return res.status(404).json({ mensagem: "Solicitação não encontrada." });
        }

        if (solicitacao.status !== "pendente") {
            return res.status(400).json({ mensagem: "Esta solicitação já foi analisada." });
        }

        const nomePendente = path.basename(solicitacao.caminho_arquivo || "");
        if (nomePendente) {
            const caminhoFisico = path.join(PASTA_MUSICAS_PENDENTES, nomePendente);
            if (fs.existsSync(caminhoFisico)) {
                fs.unlinkSync(caminhoFisico);
            }
        }

        const atualizada = await solicitacoesMusicasModel.atualizarStatus(id, "recusada", "");

        if (solicitacao.usuarios_id) {
            await notificacoesModel.criar(
                solicitacao.usuarios_id,
                "Solicitação de música recusada",
                `Sua solicitação da música "${solicitacao.titulo}" foi recusada pela administração.`
            );
        }

        return res.json({
            mensagem: "Solicitação recusada e arquivo de áudio removido do servidor.",
            solicitacao: atualizada
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ mensagem: "Erro ao recusar música." });
    }
}

async function deletarMusicaAdmin(req, res) {
    try {
        const arquivoSolicitado = (req.body && req.body.arquivo) || req.params.arquivo;
        if (!arquivoSolicitado || typeof arquivoSolicitado !== "string") {
            return res.status(400).json({ mensagem: "Informe o arquivo de música a ser deletado." });
        }

        const nomeSeguro = path.basename(arquivoSolicitado);
        if (nomeSeguro !== arquivoSolicitado || nomeSeguro.includes("..")) {
            return res.status(400).json({ mensagem: "Nome de arquivo inválido." });
        }

        const ext = path.extname(nomeSeguro).toLowerCase();
        if (!EXTENSOES_AUDIO.includes(ext)) {
            return res.status(400).json({ mensagem: "Arquivo não é um formato de áudio válido." });
        }

        const caminhoFisico = path.resolve(PASTA_MUSICAS, nomeSeguro);
        if (!caminhoFisico.startsWith(PASTA_MUSICAS + path.sep)) {
            return res.status(400).json({ mensagem: "Caminho de arquivo inválido." });
        }

        if (!fs.existsSync(caminhoFisico)) {
            return res.status(404).json({ mensagem: "Música não encontrada na biblioteca." });
        }

        fs.unlinkSync(caminhoFisico);

        return res.json({
            mensagem: "Música deletada com sucesso!"
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ mensagem: "Erro ao deletar música." });
    }
}

module.exports = {
    PASTA_MUSICAS,
    PASTA_MUSICAS_PENDENTES,
    listarMusicas,
    uploadMusicaAdmin,
    deletarMusicaAdmin,
    solicitarMusica,
    minhasSolicitacoesMusicas,
    listarSolicitacoesMusicas,
    streamMusicaSolicitada,
    aprovarSolicitacaoMusica,
    recusarSolicitacaoMusica
};
