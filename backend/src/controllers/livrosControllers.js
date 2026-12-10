const path = require("path");
const listaLivros = require("../models/livrosModels");
const {
    salvarArquivoBase64,
    salvarTextoEmArquivo,
    salvarJsonEmArquivo,
    extrairConteudoDocx,
    extrairTextoDoc,
    normalizarLinkGoogleDocs
} = require("../utils/documentos");

const listarLivros = async (req, res) => {
    try {
        const { genero, criado_por } = req.query;
        const livros = await listaLivros.buscarTodos(genero, criado_por);
        const formatados = livros.map(l => ({
            ...l,
            titulo: l.titulo || l["título"]
        }));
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

        if(!livro) {
            return res.status(404).json({
                mensagem: "Livro não encontrado!"
            });
        }

        res.json({
            ...livro,
            titulo: livro.titulo || livro["título"]
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ mensagem: "Erro ao buscar livro." });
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
            criado_por,
            usuarios_id,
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
            criado_por: criado_por !== undefined ? criado_por : usuarios_id
        });

        res.status(201).json({
            ...novoLivro,
            titulo: novoLivro.titulo || novoLivro["título"]
        });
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

        if(!livro) {
            return res.status(404).json({
                mensagem: "Livro não encontrado!"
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

const deletarLivro = async (req, res) => {
    try {
        const id = req.params.id;
        const livroDeletar = await listaLivros.buscarId(id);

        if(!livroDeletar || livroDeletar === -1) {
            return res.status(404).json({
                mensagem: "Livro não encontrado!"
            });
        }

        await listaLivros.deletar(id);

        res.json({
            mensagem: "Livro deletado!"
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ mensagem: "Erro ao deletar livro." });
    }
};

const buscarLivrosPorAutor = async (req, res) => {
    try {
        const autorId = req.params.id || req.params.autorId;
        const livros = await listaLivros.buscarPorAutor(autorId);

        res.json(livros);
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
        const formatados = livros.map(l => ({
            ...l,
            titulo: l.titulo || l["título"]
        }));
        res.json(formatados);
    } catch (error) {
        console.error(error);
        res.status(500).json({ mensagem: "Erro ao buscar livros criados pelo usuário." });
    }
};

module.exports = {
    listarLivros,
    pesquisarLivro,
    criarLivro,
    atualizarLivro,
    deletarLivro,
    buscarLivrosPorAutor,
    buscarLivrosPorUsuario,
    buscarEmprestimosPorLivro
};
