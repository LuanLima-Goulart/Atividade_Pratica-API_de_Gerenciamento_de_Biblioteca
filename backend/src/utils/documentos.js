const fs = require("fs");
const path = require("path");
const zlib = require("zlib");

const PASTA_UPLOADS = path.resolve(__dirname, "../../uploads");

function garantirPasta(caminhoPasta) {
    if (!fs.existsSync(caminhoPasta)) {
        fs.mkdirSync(caminhoPasta, { recursive: true });
    }
}

function obterExtensaoMime(mime, extensaoPadrao) {
    const mapa = {
        "image/jpeg": ".jpg",
        "image/jpg": ".jpg",
        "image/png": ".png",
        "image/webp": ".webp",
        "image/gif": ".gif",
        "application/pdf": ".pdf",
        "text/plain": ".txt",
        "application/msword": ".doc",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ".docx",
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
    return mapa[mime] || extensaoPadrao || ".bin";
}

function decodificarDataUrl(dataUrl) {
    if (!dataUrl || typeof dataUrl !== "string") {
        return null;
    }
    const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/s);
    if (!match) {
        return null;
    }
    return {
        mime: match[1].toLowerCase(),
        buffer: Buffer.from(match[2], "base64")
    };
}

function salvarArquivoBase64(dataUrl, subpasta, prefixo, extensaoPadrao) {
    const decodificado = decodificarDataUrl(dataUrl);
    if (!decodificado) {
        return null;
    }

    const pastaDestino = path.join(PASTA_UPLOADS, subpasta);
    garantirPasta(pastaDestino);

    const extensao = extensaoPadrao || obterExtensaoMime(decodificado.mime, ".bin");
    const nomeArquivo = `${prefixo}_${Date.now()}_${Math.floor(Math.random() * 100000)}${extensao}`;
    const caminhoCompleto = path.join(pastaDestino, nomeArquivo);

    fs.writeFileSync(caminhoCompleto, decodificado.buffer);

    return {
        url: `/uploads/${subpasta}/${nomeArquivo}`,
        caminho: caminhoCompleto,
        buffer: decodificado.buffer,
        mime: decodificado.mime,
        extensao
    };
}

function salvarBufferEmArquivo(buffer, subpasta, prefixo, extensao) {
    const pastaDestino = path.join(PASTA_UPLOADS, subpasta);
    garantirPasta(pastaDestino);

    const extLimpa = extensao && extensao.startsWith(".") ? extensao.toLowerCase() : `.${(extensao || "bin").toLowerCase()}`;
    const nomeArquivo = `${prefixo}_${Date.now()}_${Math.floor(Math.random() * 100000)}${extLimpa}`;
    const caminhoCompleto = path.join(pastaDestino, nomeArquivo);

    fs.writeFileSync(caminhoCompleto, buffer);

    const subpastaUrl = subpasta.replace(/\\/g, "/");
    return `/uploads/${subpastaUrl}/${nomeArquivo}`;
}

function salvarTextoEmArquivo(texto, subpasta, prefixo) {
    const pastaDestino = path.join(PASTA_UPLOADS, subpasta);
    garantirPasta(pastaDestino);

    const nomeArquivo = `${prefixo}_${Date.now()}_${Math.floor(Math.random() * 100000)}.txt`;
    const caminhoCompleto = path.join(pastaDestino, nomeArquivo);

    fs.writeFileSync(caminhoCompleto, texto, "utf8");

    return `/uploads/${subpasta}/${nomeArquivo}`;
}

function salvarJsonEmArquivo(dados, subpasta, prefixo) {
    const pastaDestino = path.join(PASTA_UPLOADS, subpasta);
    garantirPasta(pastaDestino);

    const nomeArquivo = `${prefixo}_${Date.now()}_${Math.floor(Math.random() * 100000)}.json`;
    const caminhoCompleto = path.join(pastaDestino, nomeArquivo);

    fs.writeFileSync(caminhoCompleto, JSON.stringify(dados), "utf8");

    return `/uploads/${subpasta}/${nomeArquivo}`;
}

function decodificarEntidadesXml(texto) {
    return texto
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, "\"")
        .replace(/&apos;/g, "'")
        .replace(/&#(\d+);/g, (_, num) => String.fromCodePoint(Number(num)))
        .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)));
}

function extrairArquivoDoZip(buffer, nomeProcurado) {
    let eocdOffset = -1;
    const limiteBusca = Math.max(0, buffer.length - 65557);

    for (let i = buffer.length - 22; i >= limiteBusca; i--) {
        if (buffer.readUInt32LE(i) === 0x06054b50) {
            eocdOffset = i;
            break;
        }
    }

    if (eocdOffset === -1) {
        return null;
    }

    const totalEntradas = buffer.readUInt16LE(eocdOffset + 10);
    let offset = buffer.readUInt32LE(eocdOffset + 16);

    for (let i = 0; i < totalEntradas; i++) {
        if (offset + 46 > buffer.length || buffer.readUInt32LE(offset) !== 0x02014b50) {
            break;
        }

        const metodo = buffer.readUInt16LE(offset + 10);
        const tamanhoComprimido = buffer.readUInt32LE(offset + 20);
        const tamanhoNome = buffer.readUInt16LE(offset + 28);
        const tamanhoExtra = buffer.readUInt16LE(offset + 30);
        const tamanhoComentario = buffer.readUInt16LE(offset + 32);
        const offsetLocal = buffer.readUInt32LE(offset + 42);

        const nomeEntrada = buffer.toString("utf8", offset + 46, offset + 46 + tamanhoNome);

        if (nomeEntrada === nomeProcurado) {
            if (buffer.readUInt32LE(offsetLocal) !== 0x04034b50) {
                return null;
            }
            const nomeLocalLen = buffer.readUInt16LE(offsetLocal + 26);
            const extraLocalLen = buffer.readUInt16LE(offsetLocal + 28);
            const inicioDados = offsetLocal + 30 + nomeLocalLen + extraLocalLen;
            const dadosBrutos = buffer.subarray(inicioDados, inicioDados + tamanhoComprimido);

            if (metodo === 0) {
                return dadosBrutos;
            }
            if (metodo === 8) {
                return zlib.inflateRawSync(dadosBrutos);
            }
            return null;
        }

        offset += 46 + tamanhoNome + tamanhoExtra + tamanhoComentario;
    }

    return null;
}

function extrairRelacoesDocx(buffer) {
    const mapa = {};
    const relsBuffer = extrairArquivoDoZip(buffer, "word/_rels/document.xml.rels");
    if (!relsBuffer) {
        return mapa;
    }

    const xmlRels = relsBuffer.toString("utf8");
    const tags = xmlRels.match(/<Relationship\b[^>]*>/gi) || [];

    for (const tag of tags) {
        const idMatch = tag.match(/\bId="([^"]+)"/i);
        const targetMatch = tag.match(/\bTarget="([^"]+)"/i);
        if (!idMatch || !targetMatch) {
            continue;
        }

        let target = targetMatch[1].replace(/\\/g, "/");
        if (target.startsWith("http://") || target.startsWith("https://")) {
            continue;
        }
        if (target.startsWith("/")) {
            target = target.slice(1);
        } else {
            target = path.posix.normalize(`word/${target}`);
        }

        mapa[idMatch[1]] = target;
    }

    return mapa;
}

function extrairConteudoDocx(buffer) {
    try {
        const xmlBuffer = extrairArquivoDoZip(buffer, "word/document.xml");
        if (!xmlBuffer) {
            return { texto: "", blocos: [] };
        }

        const relacoes = extrairRelacoesDocx(buffer);
        const imagensSalvas = {};

        function obterUrlImagem(rId) {
            if (!rId || !relacoes[rId]) {
                return null;
            }
            if (imagensSalvas[rId]) {
                return imagensSalvas[rId];
            }

            const caminhoZip = relacoes[rId];
            const imgBuffer = extrairArquivoDoZip(buffer, caminhoZip);
            if (!imgBuffer) {
                return null;
            }

            const ext = path.extname(caminhoZip) || ".png";
            const url = salvarBufferEmArquivo(imgBuffer, "documentos/imagens", "docimg", ext);
            imagensSalvas[rId] = url;
            return url;
        }

        const xml = xmlBuffer
            .toString("utf8")
            .replace(/<mc:Fallback>[\s\S]*?<\/mc:Fallback>/gi, "");

        const paragrafos = xml.split(/<\/w:p>/i);
        const blocos = [];
        const linhasTexto = [];
        const regexTokens = /<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>|<w:tab[^>]*\/>|<w:br[^>]*\/>|<(?:a:blip|v:imagedata)\b[^>]*>/gi;

        for (const p of paragrafos) {
            let textoAtual = "";
            let match;
            regexTokens.lastIndex = 0;

            while ((match = regexTokens.exec(p)) !== null) {
                const token = match[0];

                if (match[1] !== undefined) {
                    textoAtual += decodificarEntidadesXml(match[1]);
                } else if (/^<w:tab/i.test(token)) {
                    textoAtual += "\t";
                } else if (/^<w:br/i.test(token)) {
                    textoAtual += "\n";
                } else {
                    const rIdMatch = token.match(/\b(?:r:embed|r:id|o:relid)="([^"]+)"/i);
                    if (rIdMatch) {
                        const limpoAntes = textoAtual.trim();
                        if (limpoAntes) {
                            blocos.push({ tipo: "texto", valor: limpoAntes });
                            linhasTexto.push(limpoAntes);
                        }
                        textoAtual = "";

                        const urlImg = obterUrlImagem(rIdMatch[1]);
                        if (urlImg) {
                            blocos.push({ tipo: "imagem", url: urlImg });
                        }
                    }
                }
            }

            const limpo = textoAtual.trim();
            if (limpo) {
                blocos.push({ tipo: "texto", valor: limpo });
                linhasTexto.push(limpo);
            }
        }

        return {
            texto: linhasTexto.join("\n\n"),
            blocos
        };
    } catch (erro) {
        console.error("Erro ao extrair conteúdo do .docx:", erro);
        return { texto: "", blocos: [] };
    }
}

function extrairTextoDocx(buffer) {
    return extrairConteudoDocx(buffer).texto;
}

function extrairTextoDoc(buffer) {
    try {
        const textoUtf16 = buffer.toString("utf16le");
        const trechosUtf16 = textoUtf16.match(/[A-Za-zÀ-ÿ0-9.,;:!?()'"\-\s]{20,}/g) || [];
        const filtradoUtf16 = trechosUtf16
            .map(t => t.replace(/\s+/g, " ").trim())
            .filter(t => t.length >= 20 && !/^Root Entry|WordDocument|SummaryInformation|Microsoft/i.test(t));

        if (filtradoUtf16.length > 0) {
            return filtradoUtf16.join("\n\n");
        }

        const textoLatin1 = buffer.toString("latin1");
        const trechosLatin1 = textoLatin1.match(/[A-Za-zÀ-ÿ0-9.,;:!?()'"\-\s]{20,}/g) || [];
        const filtradoLatin1 = trechosLatin1
            .map(t => t.replace(/\s+/g, " ").trim())
            .filter(t => t.length >= 20 && !/^Root Entry|WordDocument|SummaryInformation|Microsoft/i.test(t));

        return filtradoLatin1.join("\n\n");
    } catch (erro) {
        console.error("Erro ao extrair texto do .doc:", erro);
        return "";
    }
}

function normalizarLinkGoogleDocs(url) {
    if (!url || typeof url !== "string") {
        return "";
    }
    const limpa = url.trim();
    const match = limpa.match(/docs\.google\.com\/document\/d\/([a-zA-Z0-9_-]+)/);
    if (match) {
        return `https://docs.google.com/document/d/${match[1]}/preview`;
    }
    return limpa;
}

module.exports = {
    PASTA_UPLOADS,
    garantirPasta,
    decodificarDataUrl,
    salvarArquivoBase64,
    salvarBufferEmArquivo,
    salvarTextoEmArquivo,
    salvarJsonEmArquivo,
    extrairConteudoDocx,
    extrairTextoDocx,
    extrairTextoDoc,
    normalizarLinkGoogleDocs
};
