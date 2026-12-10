const fs = require("fs");
const path = require("path");
const listaGeneros = require("../models/generosModels");
const solicitacoesGenerosModel = require("../models/solicitacoesGenerosModels");
const notificacoesModel = require("../models/notificacoesModels");
const { salvarArquivoBase64, PASTA_UPLOADS } = require("../utils/documentos");

const listarGeneros = async (req, res) => {
    try {
        const generos = await listaGeneros.buscarTodos();
        res.json(generos);
    } catch (error) {
        console.error(error);
        res.status(500).json({ mensagem: "Erro ao buscar gêneros." });
    }
};

const pesquisarGenero = async (req, res) => {
    try {
        const id = req.params.id;
        const genero = await listaGeneros.buscarId(id);

        if (!genero) {
            return res.status(404).json({
                mensagem: "Gênero não encontrado!"
            });
        }

        res.json(genero);
    } catch (error) {
        console.error(error);
        res.status(500).json({ mensagem: "Erro ao buscar gênero." });
    }
};

const criarGenero = async (req, res) => {
    try {
        const { nome, imagem, imagem_base64 } = req.body;

        if (!nome || !String(nome).trim()) {
            return res.status(400).json({ mensagem: "Informe o nome do gênero." });
        }

        const nomeLimpo = String(nome).trim();
        const imagemRecebida = imagem_base64 || imagem;

        if (!imagemRecebida || typeof imagemRecebida !== "string") {
            return res.status(400).json({ mensagem: "Envie a imagem representativa do gênero." });
        }

        let imagemFinal = imagemRecebida;
        if (imagemRecebida.startsWith("data:image/")) {
            const salva = salvarArquivoBase64(imagemRecebida, "generos", "genero");
            if (!salva) {
                return res.status(400).json({ mensagem: "Imagem inválida." });
            }
            imagemFinal = salva.url;
        }

        const existente = await listaGeneros.buscarPorNome(nomeLimpo);
        if (existente) {
            if (!existente.imagem) {
                const atualizado = await listaGeneros.editar(existente.id, nomeLimpo, imagemFinal);
                return res.status(200).json(atualizado);
            }
            return res.status(409).json({ mensagem: "Já existe um gênero com este nome." });
        }

        const novoGenero = await listaGeneros.criar(nomeLimpo, imagemFinal);

        return res.status(201).json(novoGenero);
    } catch (error) {
        console.error(error);
        return res.status(500).json({ mensagem: "Erro ao criar gênero." });
    }
};

const atualizarGenero = async (req, res) => {
    try {
        const id = req.params.id;
        const { nome, imagem, imagem_base64 } = req.body;
        const genero = await listaGeneros.buscarId(id);

        if (!genero) {
            return res.status(404).json({
                mensagem: "Gênero não encontrado!"
            });
        }

        let imagemFinal = undefined;
        const imagemRecebida = imagem_base64 !== undefined ? imagem_base64 : imagem;
        if (imagemRecebida !== undefined) {
            if (typeof imagemRecebida === "string" && imagemRecebida.startsWith("data:image/")) {
                const salva = salvarArquivoBase64(imagemRecebida, "generos", "genero");
                if (salva) {
                    imagemFinal = salva.url;
                }
            } else {
                imagemFinal = imagemRecebida;
            }
        }

        const generoAtualizado = await listaGeneros.editar(id, nome || genero.nome, imagemFinal);
        res.json(generoAtualizado);
    } catch (error) {
        console.error(error);
        res.status(500).json({ mensagem: "Erro ao atualizar gênero." });
    }
};

const deletarGenero = async (req, res) => {
    try {
        const id = req.params.id;
        const generoDeletar = await listaGeneros.buscarId(id);

        if (!generoDeletar) {
            return res.status(404).json({
                mensagem: "Gênero não encontrado!"
            });
        }

        await listaGeneros.deletar(id);

        if (generoDeletar.imagem && typeof generoDeletar.imagem === "string" && generoDeletar.imagem.startsWith("/uploads/generos/")) {
            const pastaGeneros = path.resolve(PASTA_UPLOADS, "generos");
            const nomeArquivo = path.basename(generoDeletar.imagem);
            const caminhoFisico = path.resolve(pastaGeneros, nomeArquivo);
            if (caminhoFisico.startsWith(pastaGeneros + path.sep) && fs.existsSync(caminhoFisico)) {
                try {
                    fs.unlinkSync(caminhoFisico);
                } catch (erro) {
                    console.error(erro);
                }
            }
        }

        res.json({
            mensagem: "Gênero deletado com sucesso!"
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ mensagem: "Erro ao deletar gênero." });
    }
};

const solicitarGenero = async (req, res) => {
    try {
        const nomeGenero = req.body.nome_genero || req.body.nome;

        if (!nomeGenero || !String(nomeGenero).trim()) {
            return res.status(400).json({ mensagem: "Informe o nome do gênero sugerido." });
        }

        const nomeLimpo = String(nomeGenero).trim();

        const existente = await listaGeneros.buscarPorNome(nomeLimpo);
        if (existente && existente.imagem) {
            return res.status(409).json({ mensagem: "Este gênero já existe no site." });
        }

        const pendente = await solicitacoesGenerosModel.buscarPendentePorNome(nomeLimpo);
        if (pendente) {
            return res.status(409).json({ mensagem: "Já existe uma solicitação pendente para este gênero." });
        }

        const solicitacao = await solicitacoesGenerosModel.criar({
            usuarios_id: req.usuario.id,
            nome_genero: nomeLimpo
        });

        return res.status(201).json({
            mensagem: "Sugestão de gênero enviada para análise do administrador!",
            solicitacao
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ mensagem: "Erro ao enviar solicitação de gênero." });
    }
};

const minhasSolicitacoesGeneros = async (req, res) => {
    try {
        const lista = await solicitacoesGenerosModel.buscarPorUsuario(req.usuario.id);
        return res.json(lista);
    } catch (error) {
        console.error(error);
        return res.status(500).json({ mensagem: "Erro ao buscar suas solicitações de gêneros." });
    }
};

const listarSolicitacoesGeneros = async (req, res) => {
    try {
        const lista = await solicitacoesGenerosModel.buscarTodas();
        return res.json(lista);
    } catch (error) {
        console.error(error);
        return res.status(500).json({ mensagem: "Erro ao buscar solicitações de gêneros." });
    }
};

const aprovarSolicitacaoGenero = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const { imagem_base64, imagem, nome_genero } = req.body;

        const solicitacao = await solicitacoesGenerosModel.buscarPorId(id);
        if (!solicitacao) {
            return res.status(404).json({ mensagem: "Solicitação de gênero não encontrada." });
        }

        if (solicitacao.status !== "pendente") {
            return res.status(400).json({ mensagem: "Esta solicitação já foi analisada." });
        }

        const imagemRecebida = imagem_base64 || imagem;
        if (!imagemRecebida || typeof imagemRecebida !== "string" || !imagemRecebida.startsWith("data:image/")) {
            return res.status(400).json({
                mensagem: "É obrigatório enviar a imagem representativa do gênero para aprovar a solicitação."
            });
        }

        const salva = salvarArquivoBase64(imagemRecebida, "generos", "genero");
        if (!salva) {
            return res.status(400).json({ mensagem: "Imagem inválida." });
        }

        const nomeFinal = String(nome_genero || solicitacao.nome_genero).trim();
        const existente = await listaGeneros.buscarPorNome(nomeFinal);
        let generoCriado;

        if (existente) {
            generoCriado = await listaGeneros.editar(existente.id, nomeFinal, salva.url);
        } else {
            generoCriado = await listaGeneros.criar(nomeFinal, salva.url);
        }

        const atualizada = await solicitacoesGenerosModel.atualizarStatus(id, "aprovada");

        if (solicitacao.usuarios_id) {
            await notificacoesModel.criar(
                solicitacao.usuarios_id,
                "Gênero aprovado!",
                `Sua sugestão de gênero "${nomeFinal}" foi aprovada e já está disponível no site!`
            );
        }

        return res.json({
            mensagem: "Gênero aprovado e criado com sucesso!",
            genero: generoCriado,
            solicitacao: atualizada
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ mensagem: "Erro ao aprovar solicitação de gênero." });
    }
};

const recusarSolicitacaoGenero = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const solicitacao = await solicitacoesGenerosModel.buscarPorId(id);

        if (!solicitacao) {
            return res.status(404).json({ mensagem: "Solicitação de gênero não encontrada." });
        }

        if (solicitacao.status !== "pendente") {
            return res.status(400).json({ mensagem: "Esta solicitação já foi analisada." });
        }

        const atualizada = await solicitacoesGenerosModel.atualizarStatus(id, "recusada");

        if (solicitacao.usuarios_id) {
            await notificacoesModel.criar(
                solicitacao.usuarios_id,
                "Solicitação de gênero recusada",
                `Sua sugestão de gênero "${solicitacao.nome_genero}" foi recusada pela administração.`
            );
        }

        return res.json({
            mensagem: "Solicitação de gênero recusada.",
            solicitacao: atualizada
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ mensagem: "Erro ao recusar solicitação de gênero." });
    }
};

module.exports = {
    listarGeneros,
    pesquisarGenero,
    criarGenero,
    atualizarGenero,
    deletarGenero,
    solicitarGenero,
    minhasSolicitacoesGeneros,
    listarSolicitacoesGeneros,
    aprovarSolicitacaoGenero,
    recusarSolicitacaoGenero
};
