const API_URL = "http://localhost:3001";

const livrosIniciais = [
    {
        id: 1,
        titulo: "A Guerra dos Boletos",
        subtitulo: "Crônicas do Cartão Estourado",
        estado_publicacao: "Publicado",
        autores: "Jorge R. R. Serasa",
        generos: "Fantasia Financeira, Fantasia",
        numero_paginas: 999,
        data_lancamento: "2026-01-15",
        faixa_etaria: "16+",
        preco: 29.90,
        idioma: "Português",
        sinopse: "O inverno está chegando, e a fatura do cartão de crédito também. Famílias lutam para não cair no rotativo.",
        conteudo: "Capítulo 1: O boleto venceu na sexta-feira e o salário só cai no quinto dia útil...",
        capa: "../assets/Fantasia.jpg"
    },
    {
        id: 2,
        titulo: "Acorde às 4h da manhã e fique com sono o dia todo",
        subtitulo: "O Guia Definitivo da Produtividade Ilusória",
        estado_publicacao: "Publicado",
        autores: "Pablo Coach Quântico",
        generos: "Charlatanismo (Autoajuda), Comédia",
        numero_paginas: 12,
        data_lancamento: "2023-04-01",
        faixa_etaria: "Livre",
        preco: 199.90,
        idioma: "Português",
        sinopse: "Arrasta pra cima e compre meu curso para descobrir como fiquei rico vendendo este livro.",
        conteudo: "Capítulo 1: Desligue o despertador, tome três litros de café e finja que está tudo sob controle.",
        capa: "../assets/Comédia.jpg"
    },
    {
        id: 3,
        titulo: "Harry Potter e o Enigma do Imposto de Renda",
        subtitulo: "A Câmara da Malha Fina",
        estado_publicacao: "Publicado",
        autores: "J.K. Rolando Lero",
        generos: "Horror Tributário, Aventura",
        numero_paginas: 500,
        data_lancamento: "2015-03-20",
        faixa_etaria: "12+",
        preco: 45.00,
        idioma: "Português",
        sinopse: "Onde a verdadeira magia negra é tentar não cair na malha fina do Leão sem a ajuda de um contador bruxo.",
        conteudo: "Capítulo 1: A carta de Hogwarts chegou, mas era uma intimação da Receita Federal.",
        capa: "../assets/Aventura.jpg"
    },
    {
        id: 4,
        titulo: "Na Minha Máquina Funciona",
        subtitulo: "Contos de Deploy na Sexta",
        estado_publicacao: "Publicado",
        autores: "Desenvolvedor Sênior de Taubaté",
        generos: "Tortura Psicológica (TI), Terror",
        numero_paginas: 404,
        data_lancamento: "2020-10-31",
        faixa_etaria: "14+",
        preco: 0.00,
        idioma: "Português",
        sinopse: "Contos de terror e suspense sobre fazer deploy na sexta-feira às 17h59 e ir embora.",
        conteudo: "Capítulo 1: Tudo passava no localhost até o cliente abrir o navegador em produção.",
        capa: "../assets/Terror.jpg"
    },
    {
        id: 5,
        titulo: "Crônicas de Zordon Galáctico",
        subtitulo: "A Guerra dos Morfadores",
        estado_publicacao: "Publicado",
        autores: "Jorge R. R. Serasa",
        generos: "Sci-Fi, Ação",
        numero_paginas: 320,
        data_lancamento: "2025-07-10",
        faixa_etaria: "12+",
        preco: 39.90,
        idioma: "Português",
        sinopse: "Quando o espaço-tempo se abre, Zordon convoca heróis improváveis de vários universos para salvar a biblioteca.",
        conteudo: "Capítulo 1: A luz azul iluminou a central de comando enquanto os portais se abriam.",
        capa: "../assets/Sci-Fi.jpg"
    },
    {
        id: 6,
        titulo: "A Piada do Coringa no Código",
        subtitulo: "Risos no Terminal",
        estado_publicacao: "Em andamento",
        autores: "Desenvolvedor Sênior de Taubaté",
        generos: "Ação, Comédia",
        numero_paginas: 180,
        data_lancamento: "2026-05-05",
        faixa_etaria: "16+",
        preco: 19.90,
        idioma: "Português",
        sinopse: "Uma aventura caótica onde cada erro de sintaxe gera uma explosão de risadas e adrenalina.",
        conteudo: "Capítulo 1: Por que tão sério com um ponto e vírgula faltando?",
        capa: "../assets/Ação.jpg"
    }
];

function obterUsuarioLogado() {
    const dados = sessionStorage.getItem("usuarioLogado");
    if (!dados) {
        return null;
    }
    try {
        const usuario = JSON.parse(dados);
        if (!usuario || (!usuario.id && !usuario.email && !usuario.nome_completo)) {
            return null;
        }
        return usuario;
    } catch (erro) {
        return null;
    }
}

function salvarUsuarioLogado(usuario) {
    sessionStorage.setItem("usuarioLogado", JSON.stringify(usuario));
}

function verificarLogin() {
    const paginaAtual = window.location.pathname.split("/").pop().toLowerCase();
    const paginasPublicas = ["login.html", "cadastrar.html", "esqueceusenha.html"];

    if (!paginasPublicas.includes(paginaAtual) && !obterUsuarioLogado()) {
        window.location.replace("login.html");
        return false;
    }
    return true;
}

verificarLogin();
window.addEventListener("pageshow", verificarLogin);

function preencherCabecalhoUsuario() {
    const nomeElemento = document.getElementById("nomeUsuarioHeader");
    const iconeUsuario = document.querySelector(".iconeUsuario");
    const btnSair = document.getElementById("btnSair");
    const usuario = obterUsuarioLogado();

    if (nomeElemento && usuario && usuario.nome_completo) {
        nomeElemento.textContent = usuario.nome_completo;
    }

    if (iconeUsuario) {
        iconeUsuario.title = "Clique para alterar sua foto de perfil";

        if (usuario && usuario.foto_perfil) {
            iconeUsuario.src = resolverUrlArquivo(usuario.foto_perfil);
        }

        iconeUsuario.addEventListener("error", function () {
            iconeUsuario.src = "../assets/usuário.png";
        });

        const inputFotoPerfil = document.createElement("input");
        inputFotoPerfil.type = "file";
        inputFotoPerfil.accept = "image/*";
        inputFotoPerfil.style.display = "none";
        iconeUsuario.parentElement.appendChild(inputFotoPerfil);

        iconeUsuario.addEventListener("click", function () {
            inputFotoPerfil.click();
        });

        inputFotoPerfil.addEventListener("change", async function () {
            const arquivo = inputFotoPerfil.files[0];
            if (!arquivo) return;

            const dataUrl = await lerArquivoComoDataUrl(arquivo);
            iconeUsuario.src = dataUrl;

            const usuarioAtual = obterUsuarioLogado();
            if (!usuarioAtual) return;

            if (usuarioAtual.id) {
                try {
                    const resposta = await fetch(`${API_URL}/usuarios/${usuarioAtual.id}`, {
                        method: "PUT",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ foto_perfil: dataUrl })
                    });
                    if (resposta.ok) {
                        const dados = await resposta.json();
                        usuarioAtual.foto_perfil = dados.foto_perfil || dataUrl;
                        salvarUsuarioLogado(usuarioAtual);
                        if (dados.foto_perfil) {
                            iconeUsuario.src = resolverUrlArquivo(dados.foto_perfil);
                        }
                        inputFotoPerfil.value = "";
                        return;
                    }
                } catch (erro) {
                    console.error(erro);
                }
            }

            usuarioAtual.foto_perfil = dataUrl;
            salvarUsuarioLogado(usuarioAtual);
            inputFotoPerfil.value = "";
        });
    }

    if (btnSair) {
        btnSair.addEventListener("click", function () {
            sessionStorage.removeItem("usuarioLogado");
            sessionStorage.removeItem("token");
        });
    }
}

function configurarOlhoSenha() {
    const iconesOlho = document.querySelectorAll(".iconeOlho");
    iconesOlho.forEach(function (icone) {
        icone.addEventListener("click", function () {
            const idCampo = icone.getAttribute("data-alvo");
            const input = document.getElementById(idCampo);
            if (!input) return;

            if (input.type === "password") {
                input.type = "text";
            } else {
                input.type = "password";
            }
        });
    });
}

async function buscarLivrosAPI(genero) {
    try {
        const url = genero
            ? `${API_URL}/livros?genero=${encodeURIComponent(genero)}`
            : `${API_URL}/livros`;
        const resposta = await fetch(url);
        if (!resposta.ok) {
            throw new Error("Erro ao consultar API");
        }
        const livros = await resposta.json();
        return { livros: livros, modoOffline: false };
    } catch (erro) {
        const salvosLocal = JSON.parse(localStorage.getItem("livrosLocais") || "[]");
        const todos = [...salvosLocal, ...livrosIniciais];
        const filtrados = genero
            ? todos.filter(l => (l.generos || "").toLowerCase().includes(genero.toLowerCase()))
            : todos;
        return { livros: filtrados, modoOffline: true };
    }
}

function resolverUrlArquivo(url) {
    if (!url || typeof url !== "string") {
        return "";
    }
    if (url.startsWith("/uploads/") || url.startsWith("/musicas/")) {
        return `${API_URL}${url}`;
    }
    return url;
}

function interpretarConteudoLivro(conteudo) {
    if (!conteudo) {
        return { tipo: "texto", texto: "" };
    }
    if (typeof conteudo === "string" && conteudo.trim().startsWith("{")) {
        try {
            const parsed = JSON.parse(conteudo);
            if (parsed && parsed.tipo) {
                return parsed;
            }
        } catch (erro) {
            return { tipo: "texto", texto: conteudo };
        }
    }
    return { tipo: "texto", texto: String(conteudo) };
}

function criarCardLivroHTML(livro, modoDeletar) {
    const card = document.createElement("div");
    card.className = modoDeletar ? "cardLivro modoDeletar" : "cardLivro";

    const titulo = livro.titulo || livro["título"] || "Livro";
    const autor = livro.autores || "Autor não informado";
    const genero = livro.generos || "";

    if (livro.capa) {
        const img = document.createElement("img");
        img.className = "capaLivroCard";
        img.src = resolverUrlArquivo(livro.capa);
        img.alt = titulo;
        card.appendChild(img);
    }

    const h3 = document.createElement("h3");
    h3.textContent = titulo;
    card.appendChild(h3);

    const pAutor = document.createElement("p");
    pAutor.textContent = autor;
    card.appendChild(pAutor);

    if (genero) {
        const pGenero = document.createElement("p");
        pGenero.textContent = genero;
        card.appendChild(pGenero);
    }

    return card;
}

let limparTecladoLeitor = null;

function garantirModalLeitor() {
    let leitor = document.getElementById("leitorLivro");
    if (leitor) {
        return leitor;
    }

    leitor = document.createElement("div");
    leitor.id = "leitorLivro";
    leitor.className = "leitorFundo";
    leitor.innerHTML = `
        <div class="leitorConteudo">
            <div class="leitorCabecalho">
                <h2 id="leitorTitulo">Leitor</h2>
                <div class="leitorInfoCabecalho">
                    <span id="leitorContador" class="leitorContador"></span>
                    <button id="btnFecharLeitor" class="btnFecharLeitor" type="button">X</button>
                </div>
            </div>
            <div id="leitorCorpo" class="leitorCorpo"></div>
        </div>
    `;
    document.body.appendChild(leitor);

    function fechar() {
        leitor.classList.remove("aberto");
        if (limparTecladoLeitor) {
            limparTecladoLeitor();
            limparTecladoLeitor = null;
        }
    }

    document.getElementById("btnFecharLeitor").addEventListener("click", fechar);
    leitor.addEventListener("click", function (evento) {
        if (evento.target === leitor) {
            fechar();
        }
    });

    return leitor;
}

async function abrirLeitorLivro(livro) {
    const leitor = garantirModalLeitor();
    const tituloEl = document.getElementById("leitorTitulo");
    const contadorEl = document.getElementById("leitorContador");
    const corpoEl = document.getElementById("leitorCorpo");

    const titulo = livro.titulo || livro["título"] || livro.nome_Livros || "Livro";
    tituloEl.textContent = titulo;
    contadorEl.textContent = "";
    corpoEl.innerHTML = "";

    if (limparTecladoLeitor) {
        limparTecladoLeitor();
        limparTecladoLeitor = null;
    }

    const info = interpretarConteudoLivro(livro.conteudo);

    if (info.tipo === "imagens" && Array.isArray(info.paginas) && info.paginas.length > 0) {
        const paginas = info.paginas.map(resolverUrlArquivo);
        let indice = 0;

        corpoEl.innerHTML = `
            <div class="leitorAreaImagens">
                <div id="zonaVoltarPagina" class="leitorZonaCliqueEsq" title="Página anterior"></div>
                <img id="leitorImagemAtual" class="leitorPaginaImagem" src="" alt="Página do livro">
                <div id="zonaAvancarPagina" class="leitorZonaCliqueDir" title="Próxima página"></div>
            </div>
            <div class="leitorControlesLivro">
                <button id="btnPaginaAnterior" class="btnPaginaLivro" type="button">← Página Anterior</button>
                <span id="leitorIndicadorBaixo" class="leitorContador"></span>
                <button id="btnProximaPagina" class="btnPaginaLivro" type="button">Próxima Página →</button>
            </div>
        `;

        const imgEl = document.getElementById("leitorImagemAtual");
        const btnAnt = document.getElementById("btnPaginaAnterior");
        const btnProx = document.getElementById("btnProximaPagina");
        const indBaixo = document.getElementById("leitorIndicadorBaixo");

        function atualizarPagina() {
            imgEl.src = paginas[indice];
            const textoCont = `Página ${indice + 1} de ${paginas.length}`;
            contadorEl.textContent = textoCont;
            indBaixo.textContent = textoCont;
            btnAnt.disabled = indice === 0;
            btnProx.disabled = indice === paginas.length - 1;
        }

        function voltar() {
            if (indice > 0) {
                indice--;
                atualizarPagina();
            }
        }

        function avancar() {
            if (indice < paginas.length - 1) {
                indice++;
                atualizarPagina();
            }
        }

        btnAnt.addEventListener("click", voltar);
        btnProx.addEventListener("click", avancar);
        document.getElementById("zonaVoltarPagina").addEventListener("click", voltar);
        document.getElementById("zonaAvancarPagina").addEventListener("click", avancar);

        function aoPressionarTecla(e) {
            if (e.key === "ArrowLeft") voltar();
            if (e.key === "ArrowRight") avancar();
            if (e.key === "Escape") {
                leitor.classList.remove("aberto");
                if (limparTecladoLeitor) {
                    limparTecladoLeitor();
                    limparTecladoLeitor = null;
                }
            }
        }

        document.addEventListener("keydown", aoPressionarTecla);
        limparTecladoLeitor = function () {
            document.removeEventListener("keydown", aoPressionarTecla);
        };

        atualizarPagina();
    } else if (info.tipo === "gdocs" && info.url) {
        contadorEl.textContent = "Google Docs (role para baixo para ler)";
        const iframe = document.createElement("iframe");
        iframe.className = "leitorIframeDocumento";
        iframe.src = info.url;
        corpoEl.appendChild(iframe);

        const rodape = document.createElement("div");
        rodape.className = "leitorControlesLivro";
        const linkExterno = document.createElement("a");
        linkExterno.href = info.urlOriginal || info.url;
        linkExterno.target = "_blank";
        linkExterno.rel = "noopener noreferrer";
        linkExterno.className = "btnPaginaLivro";
        linkExterno.style.textDecoration = "none";
        linkExterno.textContent = "Abrir documento em nova aba";
        rodape.appendChild(linkExterno);
        corpoEl.appendChild(rodape);
    } else if (info.tipo === "documento" && info.formato === "pdf" && info.arquivoUrl) {
        contadorEl.textContent = `Documento PDF (${info.nome || "arquivo.pdf"})`;
        const iframe = document.createElement("iframe");
        iframe.className = "leitorIframeDocumento";
        iframe.src = resolverUrlArquivo(info.arquivoUrl);
        corpoEl.appendChild(iframe);
    } else {
        contadorEl.textContent = info.nome ? `Documento: ${info.nome}` : "Leitura contínua";
        const areaDoc = document.createElement("div");
        areaDoc.className = "leitorAreaDocumento";

        const folha = document.createElement("div");
        folha.className = "leitorFolhaDocumento";

        let textoFinal = info.texto || "";
        if (!textoFinal && info.textoUrl) {
            folha.textContent = "Carregando documento...";
            areaDoc.appendChild(folha);
            corpoEl.appendChild(areaDoc);
            try {
                const respTexto = await fetch(resolverUrlArquivo(info.textoUrl));
                if (respTexto.ok) {
                    textoFinal = await respTexto.text();
                }
            } catch (erro) {
                textoFinal = "";
            }
            folha.textContent = "";
        } else {
            areaDoc.appendChild(folha);
            corpoEl.appendChild(areaDoc);
        }

        if (textoFinal && textoFinal.trim()) {
            const blocos = textoFinal.split(/\n{2,}/);
            blocos.forEach(function (bloco) {
                const p = document.createElement("p");
                p.textContent = bloco.trim();
                folha.appendChild(p);
            });
        } else {
            const pAviso = document.createElement("p");
            pAviso.textContent = "Não foi possível exibir a prévia de texto deste arquivo diretamente. Use o botão abaixo para baixar e abrir o documento.";
            folha.appendChild(pAviso);
        }

        if (info.arquivoUrl) {
            const divDown = document.createElement("div");
            divDown.className = "leitorAcaoDownload";
            const linkDown = document.createElement("a");
            linkDown.href = resolverUrlArquivo(info.arquivoUrl);
            linkDown.download = info.nome || "documento";
            linkDown.target = "_blank";
            linkDown.textContent = `Baixar documento original (${info.nome || info.formato})`;
            divDown.appendChild(linkDown);
            areaDoc.appendChild(divDown);
        }
    }

    leitor.classList.add("aberto");
}

function abrirModalLivro(livro, opcoes = {}) {
    const modal = document.getElementById("modalLivro");
    if (!modal) return;

    const titulo = livro.titulo || livro["título"] || livro.nome_Livros || "Livro";
    const subtitulo = livro.subtitulo || "";
    const autores = livro.autores || livro.nome_Autores || "Não informado";
    const generos = livro.generos || "Não informado";
    const paginas = livro.numero_paginas || 0;
    const idioma = livro.idioma || "Português";
    const faixa = livro.faixa_etaria || "Livre";
    const preco = livro.preco !== undefined && livro.preco !== null ? Number(livro.preco).toFixed(2) : "0.00";
    const sinopse = livro.sinopse || "Sem sinopse cadastrada.";
    const infoConteudo = interpretarConteudoLivro(livro.conteudo);

    let resumoConteudo = "Conteúdo disponível para leitura.";
    if (infoConteudo.tipo === "imagens") {
        const qtd = Array.isArray(infoConteudo.paginas) ? infoConteudo.paginas.length : 0;
        resumoConteudo = `Livro em imagens (${qtd} página(s)) — leitura passando páginas.`;
    } else if (infoConteudo.tipo === "documento") {
        resumoConteudo = `Documento ${infoConteudo.nome || ""} — leitura rolando para baixo.`;
    } else if (infoConteudo.tipo === "gdocs") {
        resumoConteudo = "Documento do Google Docs — leitura rolando para baixo.";
    } else if (infoConteudo.texto) {
        resumoConteudo = infoConteudo.texto.length > 220
            ? `${infoConteudo.texto.slice(0, 220)}...`
            : infoConteudo.texto;
    }

    const capaUrl = resolverUrlArquivo(livro.capa);
    const corpo = document.getElementById("modalLivroCorpo");
    corpo.innerHTML = `
        ${capaUrl ? `<img class="modalCapa" src="${capaUrl}" alt="${titulo}">` : ""}
        <h2>${titulo}</h2>
        ${subtitulo ? `<p class="modalTexto"><strong>Subtítulo:</strong> ${subtitulo}</p>` : ""}
        <p class="modalTexto"><strong>Autor(es):</strong> ${autores}</p>
        <p class="modalTexto"><strong>Gênero(s):</strong> ${generos}</p>
        <p class="modalTexto"><strong>Páginas:</strong> ${paginas} | <strong>Idioma:</strong> ${idioma} | <strong>Faixa etária:</strong> ${faixa}</p>
        <p class="modalTexto"><strong>Preço:</strong> R$ ${preco}</p>
        <p class="modalTexto"><strong>Sinopse:</strong> ${sinopse}</p>
        <p class="modalTexto"><strong>Formato de leitura:</strong> ${resumoConteudo}</p>
        <div style="margin-top: 16px; display: flex; gap: 12px; flex-wrap: wrap;">
            <button id="btnAbrirLeitorModal" class="btnSalvarLivro" type="button">Abrir Leitor</button>
            ${opcoes.idEmprestimo
                ? `<button id="btnDevolverLivroModal" class="btnVoltarLivro" type="button">Finalizar Leitura</button>`
                : `<button id="btnLerLivroModal" class="btnVoltarLivro" type="button">Adicionar em Lendo</button>`
            }
        </div>
    `;

    modal.classList.add("aberto");

    const btnAbrirLeitor = document.getElementById("btnAbrirLeitorModal");
    if (btnAbrirLeitor) {
        btnAbrirLeitor.addEventListener("click", function () {
            modal.classList.remove("aberto");
            abrirLeitorLivro(livro);
        });
    }

    const btnLer = document.getElementById("btnLerLivroModal");
    if (btnLer) {
        btnLer.addEventListener("click", async function () {
            await iniciarLeituraLivro(livro);
            modal.classList.remove("aberto");
            abrirLeitorLivro(livro);
        });
    }

    const btnDevolver = document.getElementById("btnDevolverLivroModal");
    if (btnDevolver && opcoes.onDevolver) {
        btnDevolver.addEventListener("click", async function () {
            await opcoes.onDevolver(opcoes.idEmprestimo);
            modal.classList.remove("aberto");
        });
    }
}

function configurarFecharModal() {
    const modal = document.getElementById("modalLivro");
    const btnFechar = document.getElementById("btnFecharModal");
    if (btnFechar && modal) {
        btnFechar.addEventListener("click", function () {
            modal.classList.remove("aberto");
        });
    }
    if (modal) {
        modal.addEventListener("click", function (evento) {
            if (evento.target === modal) {
                modal.classList.remove("aberto");
            }
        });
    }
}

async function iniciarLeituraLivro(livro) {
    const usuario = obterUsuarioLogado();
    const hoje = new Date();
    const daqui14Dias = new Date();
    daqui14Dias.setDate(hoje.getDate() + 14);

    const formatarDataISO = function (d) {
        return d.toISOString().split("T")[0];
    };

    try {
        if (!usuario || !usuario.id) {
            throw new Error("Usuário sem sessão no banco");
        }

        const resposta = await fetch(`${API_URL}/emprestimos`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                data_emprestimo: formatarDataISO(hoje),
                data_devolucao: formatarDataISO(daqui14Dias),
                usuarios_id: usuario.id,
                livros_id: livro.id
            })
        });

        if (!resposta.ok) {
            throw new Error("Erro ao registrar leitura");
        }

        alert("Livro adicionado à sua lista 'Lendo'!");
    } catch (erro) {
        const lendoLocais = JSON.parse(localStorage.getItem("lendoLocais") || "[]");
        const jaExiste = lendoLocais.some(item => item.livros_id === livro.id);
        if (!jaExiste) {
            lendoLocais.push({
                id_Emprestimos: Date.now(),
                livros_id: livro.id,
                nome_Livros: livro.titulo || livro["título"],
                nome_Autores: livro.autores || "Não informado",
                capa: livro.capa || "",
                sinopse: livro.sinopse || "",
                conteudo: livro.conteudo || "",
                numero_paginas: livro.numero_paginas || 0,
                subtitulo: livro.subtitulo || ""
            });
            localStorage.setItem("lendoLocais", JSON.stringify(lendoLocais));
        }
        alert("Livro salvo na sua lista 'Lendo'!");
    }
}

function iniciarLogin() {
    const form = document.getElementById("formLogin");
    if (!form) return;

    form.addEventListener("submit", async function (evento) {
        evento.preventDefault();

        const email = document.getElementById("email").value.trim();
        const senha = document.getElementById("senha").value;
        const msgErro = document.getElementById("mensagemErro");
        msgErro.textContent = "";

        try {
            const resposta = await fetch(`${API_URL}/auth/login`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, senha })
            });

            const dados = await resposta.json();

            if (!resposta.ok) {
                msgErro.textContent = dados.mensagem || "E-mail ou senha inválidos.";
                return;
            }

            if (dados.token) {
                sessionStorage.setItem("token", dados.token);
            }
            salvarUsuarioLogado(dados.usuario);
            window.location.href = "menuPrincipal.html";
        } catch (erro) {
            msgErro.textContent = "Não foi possível conectar ao servidor (http://localhost:3001).";
        }
    });
}

function iniciarCadastro() {
    const form = document.getElementById("formCadastro");
    if (!form) return;

    form.addEventListener("submit", async function (evento) {
        evento.preventDefault();

        const nome_completo = document.getElementById("nomeCompleto").value.trim();
        const email = document.getElementById("emailCadastro").value.trim();
        const senha = document.getElementById("senhaCadastro").value;
        const cpf = document.getElementById("cpfCadastro").value.trim();
        const telefone = document.getElementById("telefoneCadastro").value.trim();
        const data_nascimento = document.getElementById("dataNascimentoCadastro").value;
        const msgErro = document.getElementById("mensagemErro");
        msgErro.textContent = "";

        try {
            const resposta = await fetch(`${API_URL}/auth/cadastrar`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    nome_completo,
                    email,
                    senha,
                    cpf,
                    telefone,
                    data_nascimento
                })
            });

            const dados = await resposta.json();

            if (!resposta.ok) {
                msgErro.textContent = dados.mensagem || "Erro ao cadastrar usuário.";
                return;
            }

            if (dados.token) {
                sessionStorage.setItem("token", dados.token);
            }
            salvarUsuarioLogado(dados.usuario);
            alert("Cadastro realizado com sucesso!");
            window.location.href = "menuPrincipal.html";
        } catch (erro) {
            msgErro.textContent = "Não foi possível conectar ao servidor (http://localhost:3001).";
        }
    });
}

function iniciarEsqueceuSenha() {
    const form = document.getElementById("formEsqueceuSenha");
    if (!form) return;

    form.addEventListener("submit", async function (evento) {
        evento.preventDefault();

        const email = document.getElementById("emailRecuperacao").value.trim();
        const cpf = document.getElementById("cpfRecuperacao").value.trim();
        const novaSenha = document.getElementById("novaSenha").value;
        const msgErro = document.getElementById("mensagemErro");
        msgErro.textContent = "";

        try {
            const resposta = await fetch(`${API_URL}/usuarios/redefinir-senha`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, cpf, novaSenha })
            });

            const dados = await resposta.json();

            if (!resposta.ok) {
                msgErro.textContent = dados.mensagem || "Erro ao redefinir senha.";
                return;
            }

            alert("Senha redefinida com sucesso! Faça login novamente.");
            window.location.href = "login.html";
        } catch (erro) {
            msgErro.textContent = "Não foi possível conectar ao servidor (http://localhost:3001).";
        }
    });
}

async function iniciarMenuPrincipal() {
    const painel = document.getElementById("painelMenuPrincipal");
    if (!painel) return;

    const { livros } = await buscarLivrosAPI();
    const containerContinuar = document.getElementById("miniContinuarLendo");
    const containerDestaques = document.getElementById("miniDestaques");
    const containerPopulares = document.getElementById("miniPopulares");

    if (containerDestaques) {
        livros.slice(0, 3).forEach(function (livro) {
            const tag = document.createElement("span");
            tag.className = "miniTagLivro";
            tag.textContent = livro.titulo || livro["título"];
            tag.addEventListener("click", function (e) {
                e.preventDefault();
                e.stopPropagation();
                abrirModalLivro(livro);
            });
            containerDestaques.appendChild(tag);
        });
    }

    if (containerPopulares) {
        livros.slice(0, 4).forEach(function (livro) {
            const tag = document.createElement("span");
            tag.className = "miniTagLivro";
            tag.textContent = livro.titulo || livro["título"];
            tag.addEventListener("click", function (e) {
                e.preventDefault();
                e.stopPropagation();
                abrirModalLivro(livro);
            });
            containerPopulares.appendChild(tag);
        });
    }

    if (containerContinuar) {
        const usuario = obterUsuarioLogado();
        let emprestimosMenu = [];
        try {
            if (usuario && usuario.id) {
                const resp = await fetch(`${API_URL}/emprestimos/usuario/${usuario.id}`);
                if (resp.ok) emprestimosMenu = await resp.json();
            }
        } catch (erro) {
            emprestimosMenu = [];
        }
        if (emprestimosMenu.length === 0) {
            emprestimosMenu = JSON.parse(localStorage.getItem("lendoLocais") || "[]");
        }
        if (emprestimosMenu.length > 0) {
            emprestimosMenu.slice(0, 2).forEach(function (emp) {
                const tag = document.createElement("span");
                tag.className = "miniTagLivro";
                tag.textContent = emp.nome_Livros;
                tag.addEventListener("click", function (e) {
                    e.preventDefault();
                    e.stopPropagation();
                    abrirModalLivro({
                        id: emp.livros_id,
                        titulo: emp.nome_Livros,
                        subtitulo: emp.subtitulo,
                        autores: emp.nome_Autores,
                        capa: emp.capa,
                        sinopse: emp.sinopse,
                        conteudo: emp.conteudo,
                        numero_paginas: emp.numero_paginas
                    }, { idEmprestimo: emp.id_Emprestimos });
                });
                containerContinuar.appendChild(tag);
            });
        }
    }

    iniciarPlayerMusicas();
}

function formatarTempoAudio(segundos) {
    if (!segundos || isNaN(segundos) || !isFinite(segundos)) {
        return "00:00";
    }
    const total = Math.floor(segundos);
    const horas = Math.floor(total / 3600);
    const minutos = Math.floor((total % 3600) / 60);
    const segs = total % 60;
    const mm = String(minutos).padStart(2, "0");
    const ss = String(segs).padStart(2, "0");
    if (horas > 0) {
        return `${String(horas).padStart(2, "0")}:${mm}:${ss}`;
    }
    return `${mm}:${ss}`;
}

async function iniciarPlayerMusicas() {
    const listaEl = document.getElementById("listaMusicasPlayer");
    if (!listaEl) return;

    const buscaInput = document.getElementById("buscaMusica");
    const progresso = document.getElementById("progressoMusica");
    const btnPlay = document.getElementById("btnPlayMusica");
    const btnAnterior = document.getElementById("btnAnteriorMusica");
    const btnProxima = document.getElementById("btnProximaMusica");

    const audio = new Audio();
    audio.preload = "metadata";

    let todasMusicas = [];
    let musicasFiltradas = [];
    let indiceAtual = 0;
    let urlCarregada = "";
    let arrastandoBarra = false;

    try {
        const resposta = await fetch(`${API_URL}/musicas`);
        if (!resposta.ok) {
            throw new Error("Erro ao carregar músicas da API");
        }
        todasMusicas = await resposta.json();
    } catch (erro) {
        todasMusicas = [
            {
                nome: "Musica para estudar e jogar(Músicas LO-FI) - 320",
                arquivo: "Musica para estudar e jogar(Músicas LO-FI) - 320.MP3",
                url: "../musicas/Musica%20para%20estudar%20e%20jogar(M%C3%BAsicas%20LO-FI)%20-%20320.MP3"
            }
        ];
    }

    musicasFiltradas = [...todasMusicas];

    function atualizarTempoNaLista() {
        const spanTempo = listaEl.querySelector(".tempoMusicaAtiva");
        if (!spanTempo) return;
        const atual = formatarTempoAudio(audio.currentTime);
        const total = formatarTempoAudio(audio.duration);
        spanTempo.textContent = audio.duration ? `${atual} / ${total}` : atual;
    }

    function renderizarMusicas() {
        listaEl.innerHTML = "";
        if (musicasFiltradas.length === 0) {
            listaEl.innerHTML = `<div class="musicaItem"><span>Nenhuma música na pasta musicas</span></div>`;
            return;
        }

        musicasFiltradas.forEach(function (musica, index) {
            const urlCompleta = resolverUrlArquivo(musica.url);
            const ativa = urlCarregada ? urlCompleta === urlCarregada : index === indiceAtual;
            const div = document.createElement("div");
            div.className = ativa ? "musicaItem tocando" : "musicaItem";

            const spanNome = document.createElement("span");
            spanNome.textContent = musica.nome;

            const spanTempo = document.createElement("span");
            if (ativa) {
                spanTempo.className = "tempoMusicaAtiva";
                spanTempo.textContent = audio.duration
                    ? `${formatarTempoAudio(audio.currentTime)} / ${formatarTempoAudio(audio.duration)}`
                    : "00:00";
            }

            div.appendChild(spanNome);
            div.appendChild(spanTempo);

            div.addEventListener("click", function () {
                indiceAtual = index;
                tocarMusicaPorIndice(indiceAtual, true);
            });

            listaEl.appendChild(div);
        });
    }

    function tocarMusicaPorIndice(indice, iniciarReproducao) {
        if (musicasFiltradas.length === 0) return;
        const musica = musicasFiltradas[indice];
        if (!musica) return;

        const urlCompleta = resolverUrlArquivo(musica.url);
        if (urlCarregada !== urlCompleta) {
            audio.src = urlCompleta;
            urlCarregada = urlCompleta;
            if (progresso) progresso.value = 0;
        }

        if (iniciarReproducao) {
            audio.play().catch(function (erro) {
                console.error(erro);
            });
        }

        renderizarMusicas();
    }

    audio.addEventListener("loadedmetadata", function () {
        atualizarTempoNaLista();
    });

    audio.addEventListener("timeupdate", function () {
        if (!arrastandoBarra && progresso && audio.duration) {
            progresso.value = (audio.currentTime / audio.duration) * 100;
        }
        atualizarTempoNaLista();
    });

    audio.addEventListener("play", function () {
        if (btnPlay) {
            btnPlay.title = "Pausar";
            btnPlay.style.opacity = "0.75";
        }
    });

    audio.addEventListener("pause", function () {
        if (btnPlay) {
            btnPlay.title = "Tocar";
            btnPlay.style.opacity = "1";
        }
    });

    audio.addEventListener("ended", function () {
        if (musicasFiltradas.length === 0) return;
        indiceAtual = (indiceAtual + 1) % musicasFiltradas.length;
        tocarMusicaPorIndice(indiceAtual, true);
    });

    if (progresso) {
        progresso.addEventListener("mousedown", function () {
            arrastandoBarra = true;
        });
        progresso.addEventListener("mouseup", function () {
            arrastandoBarra = false;
        });
        progresso.addEventListener("input", function () {
            if (audio.duration) {
                audio.currentTime = (Number(progresso.value) / 100) * audio.duration;
                atualizarTempoNaLista();
            }
        });
    }

    if (btnPlay) {
        btnPlay.addEventListener("click", function () {
            if (musicasFiltradas.length === 0) return;
            if (!urlCarregada) {
                tocarMusicaPorIndice(indiceAtual, true);
                return;
            }
            if (audio.paused) {
                audio.play().catch(function (erro) {
                    console.error(erro);
                });
            } else {
                audio.pause();
            }
        });
    }

    if (btnAnterior) {
        btnAnterior.addEventListener("click", function () {
            if (musicasFiltradas.length === 0) return;
            indiceAtual = (indiceAtual - 1 + musicasFiltradas.length) % musicasFiltradas.length;
            tocarMusicaPorIndice(indiceAtual, true);
        });
    }

    if (btnProxima) {
        btnProxima.addEventListener("click", function () {
            if (musicasFiltradas.length === 0) return;
            indiceAtual = (indiceAtual + 1) % musicasFiltradas.length;
            tocarMusicaPorIndice(indiceAtual, true);
        });
    }

    if (buscaInput) {
        buscaInput.addEventListener("input", function () {
            const termo = buscaInput.value.toLowerCase();
            musicasFiltradas = todasMusicas.filter(m => m.nome.toLowerCase().includes(termo));
            indiceAtual = 0;
            renderizarMusicas();
        });
    }

    renderizarMusicas();
}

function iniciarGeneros() {
    const cardsGenero = document.querySelectorAll(".cardGenero");
    if (cardsGenero.length === 0) return;

    const secaoResultado = document.getElementById("resultadoGenero");
    const tituloGenero = document.getElementById("tituloGeneroSelecionado");
    const gradeLivros = document.getElementById("gradeLivrosGenero");

    cardsGenero.forEach(function (card) {
        card.addEventListener("click", async function () {
            const genero = card.getAttribute("data-genero");
            const { livros } = await buscarLivrosAPI(genero);

            tituloGenero.textContent = `Livros de ${genero}`;
            secaoResultado.style.display = "block";
            gradeLivros.innerHTML = "";

            if (livros.length === 0) {
                gradeLivros.innerHTML = `<p class="avisoStatus">Nenhum livro cadastrado neste gênero ainda.</p>`;
            } else {
                livros.forEach(function (livro) {
                    const cardLivro = criarCardLivroHTML(livro, false);
                    cardLivro.addEventListener("click", function () {
                        abrirModalLivro(livro);
                    });
                    gradeLivros.appendChild(cardLivro);
                });
            }

            secaoResultado.scrollIntoView({ behavior: "smooth" });
        });
    });
}

async function iniciarRecentes() {
    const grade = document.getElementById("gradeRecentes");
    if (!grade) return;

    const { livros } = await buscarLivrosAPI();
    grade.innerHTML = "";

    livros.forEach(function (livro) {
        const card = criarCardLivroHTML(livro, false);
        card.addEventListener("click", function () {
            abrirModalLivro(livro);
        });
        grade.appendChild(card);
    });
}

async function iniciarCatalogo() {
    const grade = document.getElementById("gradeCatalogo");
    const inputPesquisa = document.getElementById("pesquisaCatalogo");
    if (!grade) return;

    const { livros } = await buscarLivrosAPI();

    function renderizar(lista) {
        grade.innerHTML = "";
        if (lista.length === 0) {
            grade.innerHTML = `<p class="avisoStatus">Nenhum livro encontrado para a pesquisa.</p>`;
            return;
        }

        lista.forEach(function (livro) {
            const card = criarCardLivroHTML(livro, false);
            card.addEventListener("click", function () {
                abrirModalLivro(livro);
            });
            grade.appendChild(card);
        });
    }

    renderizar(livros);

    if (inputPesquisa) {
        inputPesquisa.addEventListener("input", function () {
            const termo = inputPesquisa.value.toLowerCase().trim();
            const filtrados = livros.filter(function (l) {
                const titulo = (l.titulo || l["título"] || "").toLowerCase();
                const autores = (l.autores || "").toLowerCase();
                const generos = (l.generos || "").toLowerCase();
                return titulo.includes(termo) || autores.includes(termo) || generos.includes(termo);
            });
            renderizar(filtrados);
        });
    }
}

async function iniciarMeusLivrosLendo() {
    const grade = document.getElementById("gradeLendo");
    if (!grade) return;

    const usuario = obterUsuarioLogado();
    let emprestimos = [];

    try {
        const rota = usuario && usuario.id
            ? `${API_URL}/emprestimos/usuario/${usuario.id}`
            : `${API_URL}/emprestimos`;
        const resposta = await fetch(rota);
        if (!resposta.ok) throw new Error("API indisponível");
        emprestimos = await resposta.json();
    } catch (erro) {
        emprestimos = JSON.parse(localStorage.getItem("lendoLocais") || "[]");
    }

    grade.innerHTML = "";

    if (emprestimos.length === 0) {
        grade.innerHTML = `<p class="avisoStatus">Você ainda não começou a ler nenhum livro. Escolha um no Catálogo!</p>`;
        return;
    }

    emprestimos.forEach(function (emp) {
        const livroObjeto = {
            id: emp.livros_id,
            titulo: emp.nome_Livros,
            subtitulo: emp.subtitulo,
            autores: emp.nome_Autores,
            capa: emp.capa,
            sinopse: emp.sinopse,
            conteudo: emp.conteudo,
            numero_paginas: emp.numero_paginas
        };

        const card = criarCardLivroHTML(livroObjeto, false);
        card.addEventListener("click", function () {
            abrirModalLivro(livroObjeto, {
                idEmprestimo: emp.id_Emprestimos,
                onDevolver: async function (idEmp) {
                    try {
                        await fetch(`${API_URL}/emprestimos/${idEmp}`, { method: "DELETE" });
                    } catch (e) {
                        const locais = JSON.parse(localStorage.getItem("lendoLocais") || "[]");
                        const restantes = locais.filter(item => item.id_Emprestimos !== idEmp);
                        localStorage.setItem("lendoLocais", JSON.stringify(restantes));
                    }
                    iniciarMeusLivrosLendo();
                }
            });
        });
        grade.appendChild(card);
    });
}

async function iniciarMeusLivrosCriar() {
    const grade = document.getElementById("gradeCriarLivros");
    const btnDeletar = document.getElementById("btnModoDeletar");
    const aviso = document.getElementById("avisoDeletar");
    if (!grade) return;

    let modoDeletar = false;

    async function carregar() {
        const usuario = obterUsuarioLogado();
        let livros = [];

        if (usuario && usuario.id) {
            try {
                const resposta = await fetch(`${API_URL}/livros/usuario/${usuario.id}`);
                if (!resposta.ok) {
                    throw new Error("Erro ao buscar livros do usuário");
                }
                livros = await resposta.json();
            } catch (erro) {
                const salvosLocal = JSON.parse(localStorage.getItem("livrosLocais") || "[]");
                livros = salvosLocal.filter(item => Number(item.criado_por) === Number(usuario.id));
            }
        }

        grade.innerHTML = "";

        if (livros.length === 0) {
            grade.innerHTML = `<p class="avisoStatus">Você ainda não criou nenhum livro. Clique em "Criar um Novo Livro" para começar!</p>`;
            return;
        }

        livros.forEach(function (livro) {
            const card = criarCardLivroHTML(livro, modoDeletar);
            card.addEventListener("click", async function () {
                const titulo = livro.titulo || livro["título"];

                if (modoDeletar) {
                    const confirmar = confirm(`Deseja realmente deletar o livro "${titulo}"?`);
                    if (!confirmar) return;

                    try {
                        const resp = await fetch(`${API_URL}/livros/${livro.id}`, { method: "DELETE" });
                        if (!resp.ok) throw new Error("Erro ao deletar na API");
                    } catch (erro) {
                        const salvosLocal = JSON.parse(localStorage.getItem("livrosLocais") || "[]");
                        const atualizados = salvosLocal.filter(item => item.id !== livro.id);
                        localStorage.setItem("livrosLocais", JSON.stringify(atualizados));
                    }

                    carregar();
                } else {
                    abrirModalLivro(livro);
                }
            });
            grade.appendChild(card);
        });
    }

    if (btnDeletar) {
        btnDeletar.addEventListener("click", function () {
            modoDeletar = !modoDeletar;
            btnDeletar.classList.toggle("modoAtivo", modoDeletar);
            if (aviso) {
                aviso.textContent = modoDeletar
                    ? "Modo de exclusão ativado: clique em um livro abaixo para deletá-lo."
                    : "";
            }
            carregar();
        });
    }

    carregar();
}

function lerArquivoComoDataUrl(arquivo) {
    return new Promise(function (resolve, reject) {
        const leitor = new FileReader();
        leitor.onload = function (e) {
            resolve(e.target.result);
        };
        leitor.onerror = function (erro) {
            reject(erro);
        };
        leitor.readAsDataURL(arquivo);
    });
}

function iniciarCriarNovoLivro() {
    const form = document.getElementById("formCriarLivro");
    if (!form) return;

    const caixaCapa = document.getElementById("caixaCapa");
    const inputCapa = document.getElementById("inputCapa");
    const previewCapa = document.getElementById("previewCapa");
    const iconeMaisCapa = document.getElementById("iconeMaisCapa");

    const caixaPaginas = document.getElementById("caixaPaginas");
    const iconeMaisPaginas = document.getElementById("iconeMaisPaginas");
    const areaPaginasInterna = document.getElementById("areaPaginasInterna");
    const btnEnviarImagens = document.getElementById("btnEnviarImagensPaginas");
    const btnEnviarDocumento = document.getElementById("btnEnviarDocumentoPaginas");
    const inputImagens = document.getElementById("inputImagensPaginas");
    const inputDocumento = document.getElementById("inputDocumentoPaginas");
    const inputLinkGoogleDocs = document.getElementById("linkGoogleDocs");
    const resumoPaginas = document.getElementById("resumoPaginas");
    const btnLimparPaginas = document.getElementById("btnLimparPaginas");
    const previewPaginasLista = document.getElementById("previewPaginasLista");

    let capaBase64 = "";
    let tipoConteudo = "";
    let paginasImagens = [];
    let documentoBase64 = "";
    let documentoNome = "";
    let documentoLink = "";

    function atualizarResumoPaginas() {
        if (previewPaginasLista) {
            previewPaginasLista.innerHTML = "";
        }

        if (tipoConteudo === "imagens" && paginasImagens.length > 0) {
            resumoPaginas.textContent = `${paginasImagens.length} imagem(ns) selecionada(s)`;
            btnLimparPaginas.style.display = "inline-block";

            paginasImagens.forEach(function (src, index) {
                const mini = document.createElement("div");
                mini.className = "miniPaginaPreview";
                mini.innerHTML = `<img src="${src}" alt="Página ${index + 1}"><span class="miniPaginaNumero">${index + 1}</span>`;
                previewPaginasLista.appendChild(mini);
            });
        } else if (tipoConteudo === "documento" && documentoNome) {
            resumoPaginas.textContent = `Documento: ${documentoNome}`;
            btnLimparPaginas.style.display = "inline-block";
        } else if (tipoConteudo === "gdocs" && documentoLink) {
            resumoPaginas.textContent = "Link do Google Docs pronto";
            btnLimparPaginas.style.display = "inline-block";
        } else {
            resumoPaginas.textContent = "";
            btnLimparPaginas.style.display = "none";
        }
    }

    function limparPaginas() {
        tipoConteudo = "";
        paginasImagens = [];
        documentoBase64 = "";
        documentoNome = "";
        documentoLink = "";
        if (inputImagens) inputImagens.value = "";
        if (inputDocumento) inputDocumento.value = "";
        if (inputLinkGoogleDocs) inputLinkGoogleDocs.value = "";
        atualizarResumoPaginas();
    }

    if (caixaCapa && inputCapa) {
        caixaCapa.addEventListener("click", function () {
            inputCapa.click();
        });

        inputCapa.addEventListener("change", async function () {
            const arquivo = inputCapa.files[0];
            if (!arquivo) return;

            capaBase64 = await lerArquivoComoDataUrl(arquivo);
            previewCapa.src = capaBase64;
            previewCapa.style.display = "block";
            iconeMaisCapa.style.display = "none";
        });
    }

    if (caixaPaginas && areaPaginasInterna) {
        caixaPaginas.addEventListener("click", function () {
            iconeMaisPaginas.style.display = "none";
            areaPaginasInterna.style.display = "flex";
        });
    }

    if (btnEnviarImagens && inputImagens) {
        btnEnviarImagens.addEventListener("click", function (e) {
            e.stopPropagation();
            inputImagens.click();
        });

        inputImagens.addEventListener("change", async function () {
            const arquivos = Array.from(inputImagens.files || []);
            if (arquivos.length === 0) return;

            documentoBase64 = "";
            documentoNome = "";
            documentoLink = "";
            if (inputDocumento) inputDocumento.value = "";
            if (inputLinkGoogleDocs) inputLinkGoogleDocs.value = "";

            for (const arquivo of arquivos) {
                const dataUrl = await lerArquivoComoDataUrl(arquivo);
                paginasImagens.push(dataUrl);
            }

            tipoConteudo = "imagens";
            inputImagens.value = "";
            atualizarResumoPaginas();
        });
    }

    if (btnEnviarDocumento && inputDocumento) {
        btnEnviarDocumento.addEventListener("click", function (e) {
            e.stopPropagation();
            inputDocumento.click();
        });

        inputDocumento.addEventListener("change", async function () {
            const arquivo = inputDocumento.files[0];
            if (!arquivo) return;

            paginasImagens = [];
            documentoLink = "";
            if (inputLinkGoogleDocs) inputLinkGoogleDocs.value = "";

            documentoBase64 = await lerArquivoComoDataUrl(arquivo);
            documentoNome = arquivo.name;
            tipoConteudo = "documento";
            atualizarResumoPaginas();
        });
    }

    if (inputLinkGoogleDocs) {
        inputLinkGoogleDocs.addEventListener("click", function (e) {
            e.stopPropagation();
        });

        inputLinkGoogleDocs.addEventListener("input", function () {
            const valor = inputLinkGoogleDocs.value.trim();
            if (valor) {
                paginasImagens = [];
                documentoBase64 = "";
                documentoNome = "";
                if (inputDocumento) inputDocumento.value = "";
                documentoLink = valor;
                tipoConteudo = "gdocs";
            } else if (tipoConteudo === "gdocs") {
                documentoLink = "";
                tipoConteudo = "";
            }
            atualizarResumoPaginas();
        });
    }

    if (btnLimparPaginas) {
        btnLimparPaginas.addEventListener("click", function (e) {
            e.stopPropagation();
            limparPaginas();
        });
    }

    form.addEventListener("submit", async function (evento) {
        evento.preventDefault();

        const usuario = obterUsuarioLogado();
        const btnSubmit = form.querySelector('button[type="submit"]');
        if (btnSubmit) {
            btnSubmit.disabled = true;
            btnSubmit.textContent = "Salvando...";
        }

        const dadosLivro = {
            titulo: document.getElementById("tituloLivro").value.trim(),
            subtitulo: document.getElementById("subtituloLivro").value.trim(),
            estado_publicacao: document.getElementById("estadoPublicacao").value.trim(),
            autores: document.getElementById("autoresLivro").value.trim(),
            tags: document.getElementById("tagsLivro").value.trim(),
            sinopse: document.getElementById("sinopseLivro").value.trim(),
            numero_paginas: tipoConteudo === "imagens" ? paginasImagens.length : 1,
            conteudo: "",
            tipo_conteudo: tipoConteudo,
            paginas_imagens: tipoConteudo === "imagens" ? paginasImagens : [],
            documento_base64: tipoConteudo === "documento" ? documentoBase64 : "",
            documento_nome: tipoConteudo === "documento" ? documentoNome : "",
            documento_link: tipoConteudo === "gdocs" ? documentoLink : "",
            data_lancamento: document.getElementById("dataLancamento").value || null,
            faixa_etaria: document.getElementById("faixaEtaria").value.trim(),
            preco: document.getElementById("precoLivro").value || 0,
            idioma: document.getElementById("idiomaLivro").value.trim(),
            capa: capaBase64,
            criado_por: usuario ? usuario.id : null
        };

        try {
            const resposta = await fetch(`${API_URL}/livros`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(dadosLivro)
            });

            if (!resposta.ok) {
                throw new Error("Erro ao salvar no banco");
            }

            alert("Livro criado com sucesso!");
            window.location.href = "meusLivros_CriarLivro.html";
        } catch (erro) {
            let conteudoLocal = "";
            if (tipoConteudo === "imagens") {
                conteudoLocal = JSON.stringify({ tipo: "imagens", paginas: paginasImagens });
            } else if (tipoConteudo === "gdocs") {
                conteudoLocal = JSON.stringify({ tipo: "gdocs", url: documentoLink, urlOriginal: documentoLink });
            }
            const salvosLocal = JSON.parse(localStorage.getItem("livrosLocais") || "[]");
            salvosLocal.unshift({
                id: Date.now(),
                ...dadosLivro,
                conteudo: conteudoLocal,
                generos: dadosLivro.tags
            });
            localStorage.setItem("livrosLocais", JSON.stringify(salvosLocal));
            alert("Livro salvo localmente (API offline)!");
            window.location.href = "meusLivros_CriarLivro.html";
        } finally {
            if (btnSubmit) {
                btnSubmit.disabled = false;
                btnSubmit.textContent = "Criar Livro";
            }
        }
    });
}

function iniciarAjuda() {
    const form = document.getElementById("formAjuda");
    const area = document.getElementById("areaMensagensAjuda");
    const lista = document.getElementById("listaMensagensAjuda");
    if (!form || !lista) return;

    function adicionarMensagemNaTela(autor, texto) {
        if (area) {
            area.style.display = "block";
        }
        const box = document.createElement("div");
        const agoraData = new Date();
        const dia = agoraData.getDate();
        const mes = agoraData.getMonth() + 1;
        const ano = agoraData.getFullYear();
        const data = `${dia}/${mes}/${ano}`;
        const hora = agoraData.getHours();
        const minutos = agoraData.getMinutes();

        box.className = "comentario-box";
        box.innerHTML = `<strong>${autor}</strong> (${data} às ${hora}h${minutos}m): <p>${texto}</p>`;
        lista.prepend(box);
    }

    form.addEventListener("submit", function (evento) {
        evento.preventDefault();

        const input = document.getElementById("mensagemAjuda");
        const mensagem = input.value.trim();
        if (!mensagem) return;

        const usuario = obterUsuarioLogado();
        const nome = usuario && usuario.nome_completo ? usuario.nome_completo : "Você";

        adicionarMensagemNaTela(nome, mensagem);

        const respostasSuporte = [
            "Dante: Recebemos sua mensagem! Só deixa eu terminar essa pizza que já resolvemos.",
            "Vergil: Sua solicitação foi anotada. Tenha motivação enquanto nosso suporte analisa.",
            "Dante & Vergil: Obrigado pelo contato! Se der erro, tente recarregar a página ou conferir o servidor."
        ];
        const respostaAleatoria = respostasSuporte[Math.floor(Math.random() * respostasSuporte.length)];
        adicionarMensagemNaTela("Suporte", respostaAleatoria);

        form.reset();
    });
}

document.addEventListener("DOMContentLoaded", function () {
    if (!verificarLogin()) return;
    preencherCabecalhoUsuario();
    configurarOlhoSenha();
    configurarFecharModal();
    iniciarLogin();
    iniciarCadastro();
    iniciarEsqueceuSenha();
    iniciarMenuPrincipal();
    iniciarGeneros();
    iniciarRecentes();
    iniciarCatalogo();
    iniciarMeusLivrosLendo();
    iniciarMeusLivrosCriar();
    iniciarCriarNovoLivro();
    iniciarAjuda();
});
