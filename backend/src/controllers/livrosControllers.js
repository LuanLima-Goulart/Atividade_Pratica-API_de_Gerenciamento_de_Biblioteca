const path = require("path");
const listaLivros = require("../models/livrosModels");
const comprasModel = require("../models/comprasModels");
const notificacoesModel = require("../models/notificacoesModels");
const {
    salvarArquivoBase64,
    salvarTextoEmArquivo,
    salvarJsonEmArquivo,
    extrairConteudoDocx,
    extrairTextoDoc,
    normalizarLinkGoogleDocs
} = require("../utils/documentos");

function descreverFormatoLeitura(conteudo) {
    if (!conteudo) {
        return "Sem conteúdo anexado.";
    }
    if (typeof conteudo === "string" && conteudo.trim().startsWith("{")) {
        try {
            const parsed = JSON.parse(conteudo);
            if (parsed.tipo === "imagens") {
                const qtd = Array.isArray(parsed.paginas) ? parsed.paginas.length : 0;
                return `Livro em imagens (${qtd} página(s)) — leitura passando páginas.`;
            }
            if (parsed.tipo === "documento") {
                return `Documento ${parsed.formato ? parsed.formato.toUpperCase() : "Word/Docs"} — leitura contínua.`;
            }
            if (parsed.tipo === "gdocs") {
                return "Documento do Google Docs — leitura contínua.";
            }
        } catch (erro) {
            return "Conteúdo em texto — leitura contínua.";
        }
    }
    return "Conteúdo em texto — leitura contínua.";
}

function montarLivroSemConteudo(livro, usuario, idsCompradosSet) {
    const ehAdmin = Boolean(usuario && usuario.tipo === "admin");
    const ehAutor = Boolean(usuario && livro.criado_por && Number(livro.criado_por) === Number(usuario.id));
    const comprado = Boolean(idsCompradosSet && idsCompradosSet.has(Number(livro.id)));
    const possuiAcesso = ehAdmin || ehAutor || comprado;

    const { conteudo, ...dadosPublicos } = livro;

    return {
        ...dadosPublicos,
        titulo: livro.titulo || livro["título"],
        preco: Number(livro.preco || 0),
        formato_leitura: descreverFormatoLeitura(conteudo),
        eh_admin: ehAdmin,
        eh_autor: ehAutor,
        comprado: comprado,
        possui_acesso: possuiAcesso
    };
}

const listarLivros = async (req, res) => {
    try {
        const { genero, criado_por } = req.query;
        const livros = await listaLivros.buscarTodos(genero, criado_por);
        const idsComprados = req.usuario
            ? new Set(await comprasModel.buscarIdsLivrosComprados(req.usuario.id))
            : new Set();

        const formatados = livros.map(l => montarLivroSemConteudo(l, req.usuario, idsComprados));
        res.json(formatados);
    } catch (error) {
        console.error(error);
        res.status(500).json({ mensagem: "Erro ao buscar livros." });
    }
};

const pesquisarLivro = async (req, res) => {
    try {
        const id = req.params.id;
        const livro = await listaLivros.buscarId(id);

        if (!livro) {
            return res.status(404).json({
                mensagem: "Livro não encontrado!"
            });
        }

        const compra = req.usuario
            ? await comprasModel.verificarCompra(req.usuario.id, livro.id)
            : null;
        const idsComprados = new Set(compra ? [Number(livro.id)] : []);

        res.json(montarLivroSemConteudo(livro, req.usuario, idsComprados));
    } catch (error) {
        console.error(error);
        res.status(500).json({ mensagem: "Erro ao buscar livro." });
    }
};

const lerLivro = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const livro = await listaLivros.buscarId(id);

        if (!livro) {
            return res.status(404).json({
                mensagem: "Livro não encontrado!"
            });
        }

        const ehAdmin = req.usuario && req.usuario.tipo === "admin";
        const ehAutor = req.usuario && livro.criado_por && Number(livro.criado_por) === Number(req.usuario.id);
        let comprado = false;

        if (!ehAdmin && !ehAutor && req.usuario) {
            const registroCompra = await comprasModel.verificarCompra(req.usuario.id, livro.id);
            comprado = Boolean(registroCompra);
        }

        if (!ehAdmin && !ehAutor && !comprado) {
            return res.status(403).json({
                mensagem: "Acesso negado. Você precisa comprar este livro para liberar a leitura."
            });
        }

        return res.json({
            id: livro.id,
            titulo: livro.titulo || livro["título"],
            subtitulo: livro.subtitulo,
            autores: livro.autores,
            generos: livro.generos,
            faixa_etaria: livro.faixa_etaria,
            numero_paginas: livro.numero_paginas,
            conteudo: livro.conteudo,
            eh_admin: ehAdmin,
            eh_autor: ehAutor,
            comprado: comprado
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ mensagem: "Erro ao carregar conteúdo do livro." });
    }
};

const criarLivro = async (req, res) => {
    try {
        const {
            titulo,
            título,
            subtitulo,
            estado_publicacao,
            autores,
            tags,
            generos,
            capa,
            conteudo,
            data_lancamento,
            faixa_etaria,
            preco,
            idioma,
            isbn,
            ano_publicacao,
            numero_paginas,
            paginas,
            sinopse,
            tipo_conteudo,
            paginas_imagens,
            documento_base64,
            documento_nome,
            documento_link
        } = req.body;

        const tituloLivro = título || titulo;
        if (!tituloLivro) {
            return res.status(400).json({ mensagem: "O título do livro é obrigatório." });
        }

        let capaFinal = capa || null;
        if (capaFinal && typeof capaFinal === "string" && capaFinal.startsWith("data:image/")) {
            const capaSalva = salvarArquivoBase64(capaFinal, "capas", "capa");
            if (capaSalva) {
                capaFinal = capaSalva.url;
            }
        }

        let conteudoFinal = conteudo || "";
        let numeroPaginasFinal = numero_paginas !== undefined ? Number(numero_paginas) : Number(paginas || 0);

        if (tipo_conteudo === "imagens" && Array.isArray(paginas_imagens) && paginas_imagens.length > 0) {
            const urlsPaginas = [];
            for (const img of paginas_imagens) {
                if (typeof img === "string" && img.startsWith("data:image/")) {
                    const salva = salvarArquivoBase64(img, "livros", "pagina");
                    if (salva) {
                        urlsPaginas.push(salva.url);
                    }
                } else if (typeof img === "string" && img.trim()) {
                    urlsPaginas.push(img.trim());
                }
            }
            conteudoFinal = JSON.stringify({
                tipo: "imagens",
                paginas: urlsPaginas
            });
            numeroPaginasFinal = urlsPaginas.length;
        } else if (tipo_conteudo === "documento" && documento_base64) {
            const extOriginal = documento_nome ? path.extname(documento_nome).toLowerCase() : "";
            const salvo = salvarArquivoBase64(documento_base64, "documentos", "doc", extOriginal || undefined);

            if (salvo) {
                const ext = (extOriginal || salvo.extensao || "").toLowerCase();
                let textoExtraido = "";
                let blocosExtraidos = [];

                if (ext === ".docx") {
                    const resultadoDocx = extrairConteudoDocx(salvo.buffer);
                    textoExtraido = resultadoDocx.texto;
                    blocosExtraidos = resultadoDocx.blocos;
                } else if (ext === ".doc") {
                    textoExtraido = extrairTextoDoc(salvo.buffer);
                } else if (ext === ".txt") {
                    textoExtraido = salvo.buffer.toString("utf8");
                }

                let textoUrl = "";
                let textoInline = textoExtraido;
                if (textoExtraido.length > 200000) {
                    textoUrl = salvarTextoEmArquivo(textoExtraido, "documentos", "texto");
                    textoInline = "";
                }

                let blocosUrl = "";
                let blocosInline = blocosExtraidos;
                if (blocosExtraidos.length > 0 && JSON.stringify(blocosExtraidos).length > 200000) {
                    blocosUrl = salvarJsonEmArquivo(blocosExtraidos, "documentos", "blocos");
                    blocosInline = [];
                }

                conteudoFinal = JSON.stringify({
                    tipo: "documento",
                    formato: ext.replace(".", "") || "doc",
                    nome: documento_nome || "documento",
                    texto: blocosExtraidos.length > 0 ? "" : textoInline,
                    textoUrl: blocosExtraidos.length > 0 ? "" : textoUrl,
                    blocos: blocosInline,
                    blocosUrl,
                    arquivoUrl: salvo.url
                });

                if (!numeroPaginasFinal || numeroPaginasFinal <= 0) {
                    const qtdImagens = blocosExtraidos.filter(b => b.tipo === "imagem").length;
                    const paginasTexto = textoExtraido ? Math.ceil(textoExtraido.length / 1800) : 0;
                    numeroPaginasFinal = Math.max(1, paginasTexto + qtdImagens);
                }
            }
        } else if (tipo_conteudo === "gdocs" && documento_link) {
            const urlPreview = normalizarLinkGoogleDocs(documento_link);
            conteudoFinal = JSON.stringify({
                tipo: "gdocs",
                url: urlPreview,
                urlOriginal: documento_link.trim()
            });
            if (!numeroPaginasFinal || numeroPaginasFinal <= 0) {
                numeroPaginasFinal = 1;
            }
        }

        const novoLivro = await listaLivros.criar({
            titulo: tituloLivro,
            subtitulo,
            estado_publicacao,
            autores,
            tags: tags || generos,
            capa: capaFinal,
            conteudo: conteudoFinal,
            data_lancamento,
            faixa_etaria,
            preco,
            idioma,
            isbn,
            ano_publicacao,
            numero_paginas: numeroPaginasFinal,
            sinopse,
            criado_por: req.usuario.id
        });

        res.status(201).json(montarLivroSemConteudo(novoLivro, req.usuario, new Set()));
    } catch (error) {
        console.error(error);
        res.status(500).json({ mensagem: "Erro ao criar livro." });
    }
};

const atualizarLivro = async (req, res) => {
    try {
        const id = req.params.id;
        const { titulo, título, isbn, ano_publicacao, numero_paginas, sinopse } = req.body;
        const livro = await listaLivros.buscarId(id);

        if (!livro) {
            return res.status(404).json({
                mensagem: "Livro não encontrado!"
            });
        }

        if (req.usuario.tipo !== "admin" && Number(livro.criado_por) !== Number(req.usuario.id)) {
            return res.status(403).json({
                mensagem: "Você não tem permissão para editar este livro."
            });
        }

        const tituloLivro = título || titulo || livro.título || livro.titulo;
        const livroAtualizado = await listaLivros.editar(id, tituloLivro, isbn, ano_publicacao, numero_paginas, sinopse);
        res.json(livroAtualizado);
    } catch (error) {
        console.error(error);
        res.status(500).json({ mensagem: "Erro ao atualizar livro." });
    }
};

const atualizarClassificacao = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const { faixa_etaria } = req.body;

        if (!faixa_etaria || !String(faixa_etaria).trim()) {
            return res.status(400).json({ mensagem: "Informe a nova classificação indicativa." });
        }

        const livro = await listaLivros.buscarId(id);
        if (!livro) {
            return res.status(404).json({ mensagem: "Livro não encontrado!" });
        }

        const atualizado = await listaLivros.atualizarClassificacao(id, String(faixa_etaria).trim());

        return res.json({
            mensagem: "Classificação indicativa atualizada com sucesso!",
            livro: montarLivroSemConteudo(atualizado, req.usuario, new Set())
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ mensagem: "Erro ao atualizar classificação indicativa." });
    }
};

const atualizarGenerosLivro = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const generosEntrada = req.body.generos !== undefined ? req.body.generos : req.body.tags;

        const livro = await listaLivros.buscarId(id);
        if (!livro) {
            return res.status(404).json({ mensagem: "Livro não encontrado!" });
        }

        const ehAdmin = req.usuario.tipo === "admin";
        const ehAutor = livro.criado_por && Number(livro.criado_por) === Number(req.usuario.id);

        if (!ehAdmin && !ehAutor) {
            return res.status(403).json({ mensagem: "Você não tem permissão para alterar os gêneros deste livro." });
        }

        const atualizado = await listaLivros.atualizarGeneros(id, generosEntrada);

        return res.json({
            mensagem: "Gêneros do livro atualizados com sucesso!",
            livro: montarLivroSemConteudo(atualizado, req.usuario, new Set())
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ mensagem: "Erro ao atualizar gêneros do livro." });
    }
};

const deletarLivro = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const livroDeletar = await listaLivros.buscarId(id);

        if (!livroDeletar) {
            return res.status(404).json({
                mensagem: "Livro não encontrado!"
            });
        }

        const ehAdmin = req.usuario.tipo === "admin";
        const ehAutor = livroDeletar.criado_por && Number(livroDeletar.criado_por) === Number(req.usuario.id);

        if (!ehAdmin && !ehAutor) {
            return res.status(403).json({
                mensagem: "Você não tem permissão para deletar este livro."
            });
        }

        const motivo = req.body && req.body.motivo ? String(req.body.motivo).trim() : "";

        if (ehAdmin && (!ehAutor || req.exigirMotivoAdmin)) {
            if (!motivo) {
                return res.status(400).json({
                    mensagem: "É obrigatório informar o motivo da exclusão do livro."
                });
            }
        }

        const tituloLivro = livroDeletar.titulo || livroDeletar["título"] || "Livro";
        const criadorId = livroDeletar.criado_por;

        await listaLivros.deletar(id);

        if (ehAdmin && criadorId && motivo) {
            await notificacoesModel.criar(
                criadorId,
                "Livro removido pela administração",
                `Seu livro "${tituloLivro}" foi deletado por um administrador. Motivo: ${motivo}`
            );
        }

        return res.json({
            mensagem: ehAdmin && criadorId && motivo
                ? "Livro deletado e autor notificado com o motivo!"
                : "Livro deletado!"
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ mensagem: "Erro ao deletar livro." });
    }
};

const deletarLivroAdmin = async (req, res) => {
    req.exigirMotivoAdmin = true;
    return deletarLivro(req, res);
};

const buscarLivrosPorAutor = async (req, res) => {
    try {
        const autorId = req.params.id || req.params.autorId;
        const livros = await listaLivros.buscarPorAutor(autorId);
        const idsComprados = req.usuario
            ? new Set(await comprasModel.buscarIdsLivrosComprados(req.usuario.id))
            : new Set();

        res.json(livros.map(l => montarLivroSemConteudo(l, req.usuario, idsComprados)));
    } catch (error) {
        console.error(error);
        res.status(500).json({ mensagem: "Erro ao buscar livros do autor." });
    }
};

const buscarEmprestimosPorLivro = async (req, res) => {
    try {
        const id = req.params.id || req.params.livroId;
        const emprestimos = await listaLivros.buscarEmprestimosPorLivro(id);

        res.json(emprestimos);
    } catch (error) {
        console.error(error);
        res.status(500).json({ mensagem: "Erro ao buscar empréstimos do livro." });
    }
};

const buscarLivrosPorUsuario = async (req, res) => {
    try {
        const usuarioId = req.params.id;
        const livros = await listaLivros.buscarPorUsuario(usuarioId);
        const idsComprados = req.usuario
            ? new Set(await comprasModel.buscarIdsLivrosComprados(req.usuario.id))
            : new Set();

        const formatados = livros.map(l => montarLivroSemConteudo(l, req.usuario, idsComprados));
        res.json(formatados);
    } catch (error) {
        console.error(error);
        res.status(500).json({ mensagem: "Erro ao buscar livros criados pelo usuário." });
    }
};

module.exports = {
    listarLivros,
    pesquisarLivro,
    lerLivro,
    criarLivro,
    atualizarLivro,
    atualizarClassificacao,
    atualizarGenerosLivro,
    deletarLivro,
    deletarLivroAdmin,
    buscarLivrosPorAutor,
    buscarLivrosPorUsuario,
    buscarEmprestimosPorLivro,
    montarLivroSemConteudo
};
