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
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ".docx"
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

function salvarTextoEmArquivo(texto, subpasta, prefixo) {
    const pastaDestino = path.join(PASTA_UPLOADS, subpasta);
    garantirPasta(pastaDestino);

    const nomeArquivo = `${prefixo}_${Date.now()}_${Math.floor(Math.random() * 100000)}.txt`;
    const caminhoCompleto = path.join(pastaDestino, nomeArquivo);

    fs.writeFileSync(caminhoCompleto, texto, "utf8");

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

function extrairTextoDocx(buffer) {
    try {
        const xmlBuffer = extrairArquivoDoZip(buffer, "word/document.xml");
        if (!xmlBuffer) {
            return "";
        }

        const xml = xmlBuffer.toString("utf8");
        const paragrafos = xml.split(/<\/w:p>/i);
        const linhas = [];

        for (const p of paragrafos) {
            const comQuebras = p
                .replace(/<w:tab[^>]*\/>/gi, "<w:t>\t</w:t>")
                .replace(/<w:br[^>]*\/>/gi, "<w:t>\n</w:t>");
            const trechos = comQuebras.match(/<w:t[^>]*>([\s\S]*?)<\/w:t>/gi);
            if (!trechos) {
                continue;
            }
            const textoParagrafo = trechos
                .map(t => t.replace(/<\/?w:t[^>]*>/gi, ""))
                .join("");
            const limpo = decodificarEntidadesXml(textoParagrafo).trim();
            if (limpo) {
                linhas.push(limpo);
            }
        }

        return linhas.join("\n\n");
    } catch (erro) {
        console.error("Erro ao extrair texto do .docx:", erro);
        return "";
    }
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
    salvarArquivoBase64,
    salvarTextoEmArquivo,
    extrairTextoDocx,
    extrairTextoDoc,
    normalizarLinkGoogleDocs
};
