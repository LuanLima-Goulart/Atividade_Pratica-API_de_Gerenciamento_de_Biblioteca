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
    const dados = localStorage.getItem("usuarioLogado");
    if (!dados) {
        return null;
    }
    try {
        return JSON.parse(dados);
    } catch (erro) {
        return null;
    }
}

function salvarUsuarioLogado(usuario) {
    localStorage.setItem("usuarioLogado", JSON.stringify(usuario));
}

function preencherCabecalhoUsuario() {
    const nomeElemento = document.getElementById("nomeUsuarioHeader");
    const btnSair = document.getElementById("btnSair");
    const usuario = obterUsuarioLogado();

    if (nomeElemento && usuario && usuario.nome_completo) {
        nomeElemento.textContent = usuario.nome_completo;
    }

    if (btnSair) {
        btnSair.addEventListener("click", function () {
            localStorage.removeItem("usuarioLogado");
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

function criarCardLivroHTML(livro, modoDeletar) {
    const card = document.createElement("div");
    card.className = modoDeletar ? "cardLivro modoDeletar" : "cardLivro";

    const titulo = livro.titulo || livro["título"] || "Livro";
    const autor = livro.autores || "Autor não informado";
    const genero = livro.generos || "";

    if (livro.capa) {
        const img = document.createElement("img");
        img.className = "capaLivroCard";
        img.src = livro.capa;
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
    const conteudo = livro.conteudo || "Conteúdo completo disponível na biblioteca.";

    const corpo = document.getElementById("modalLivroCorpo");
    corpo.innerHTML = `
        ${livro.capa ? `<img class="modalCapa" src="${livro.capa}" alt="${titulo}">` : ""}
        <h2>${titulo}</h2>
        ${subtitulo ? `<p class="modalTexto"><strong>Subtítulo:</strong> ${subtitulo}</p>` : ""}
        <p class="modalTexto"><strong>Autor(es):</strong> ${autores}</p>
        <p class="modalTexto"><strong>Gênero(s):</strong> ${generos}</p>
        <p class="modalTexto"><strong>Páginas:</strong> ${paginas} | <strong>Idioma:</strong> ${idioma} | <strong>Faixa etária:</strong> ${faixa}</p>
        <p class="modalTexto"><strong>Preço:</strong> R$ ${preco}</p>
        <p class="modalTexto"><strong>Sinopse:</strong> ${sinopse}</p>
        <p class="modalTexto"><strong>Trecho / Páginas:</strong> ${conteudo}</p>
        <div style="margin-top: 16px; display: flex; gap: 12px; flex-wrap: wrap;">
            ${opcoes.idEmprestimo
                ? `<button id="btnDevolverLivroModal" class="btnSalvarLivro">Finalizar Leitura</button>`
                : `<button id="btnLerLivroModal" class="btnSalvarLivro">Ler Livro (Adicionar em Lendo)</button>`
            }
        </div>
    `;

    modal.classList.add("aberto");

    const btnLer = document.getElementById("btnLerLivroModal");
    if (btnLer) {
        btnLer.addEventListener("click", async function () {
            await iniciarLeituraLivro(livro);
            modal.classList.remove("aberto");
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
            const resposta = await fetch(`${API_URL}/usuarios/login`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, senha })
            });

            const dados = await resposta.json();

            if (!resposta.ok) {
                msgErro.textContent = dados.mensagem || "E-mail ou senha inválidos.";
                return;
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
            const resposta = await fetch(`${API_URL}/usuarios`, {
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

function iniciarPlayerMusicas() {
    const listaEl = document.getElementById("listaMusicasPlayer");
    if (!listaEl) return;

    const musicasIniciais = [
        { nome: "Devil Trigger - Dante Theme", duracao: "03:45" },
        { nome: "Bury the Light - Vergil", duracao: "04:50" },
        { nome: "Lo-fi da Biblioteca", duracao: "02:30" },
        { nome: "Tema do Zordon (Power Rangers)", duracao: "03:10" },
        { nome: "Coringa Jazz Noturno", duracao: "04:05" }
    ];

    let musicasFiltradas = [...musicasIniciais];
    let indiceAtual = 0;
    let tocando = false;
    let timer = null;

    const buscaInput = document.getElementById("buscaMusica");
    const progresso = document.getElementById("progressoMusica");
    const btnPlay = document.getElementById("btnPlayMusica");
    const btnAnterior = document.getElementById("btnAnteriorMusica");
    const btnProxima = document.getElementById("btnProximaMusica");

    function renderizarMusicas() {
        listaEl.innerHTML = "";
        musicasFiltradas.forEach(function (musica, index) {
            const div = document.createElement("div");
            div.className = index === indiceAtual ? "musicaItem tocando" : "musicaItem";
            div.innerHTML = `<span>${musica.nome}</span><span>${musica.duracao}</span>`;
            div.addEventListener("click", function () {
                indiceAtual = index;
                progresso.value = 0;
                tocando = true;
                atualizarTimer();
                renderizarMusicas();
            });
            listaEl.appendChild(div);
        });
    }

    function atualizarTimer() {
        if (timer) {
            clearInterval(timer);
            timer = null;
        }
        if (tocando) {
            timer = setInterval(function () {
                let atual = Number(progresso.value);
                if (atual >= 100) {
                    indiceAtual = (indiceAtual + 1) % musicasFiltradas.length;
                    progresso.value = 0;
                    renderizarMusicas();
                } else {
                    progresso.value = atual + 2;
                }
            }, 500);
        }
    }

    if (btnPlay) {
        btnPlay.addEventListener("click", function () {
            tocando = !tocando;
            btnPlay.title = tocando ? "Pausar" : "Tocar";
            atualizarTimer();
        });
    }

    if (btnAnterior) {
        btnAnterior.addEventListener("click", function () {
            if (musicasFiltradas.length === 0) return;
            indiceAtual = (indiceAtual - 1 + musicasFiltradas.length) % musicasFiltradas.length;
            progresso.value = 0;
            renderizarMusicas();
        });
    }

    if (btnProxima) {
        btnProxima.addEventListener("click", function () {
            if (musicasFiltradas.length === 0) return;
            indiceAtual = (indiceAtual + 1) % musicasFiltradas.length;
            progresso.value = 0;
            renderizarMusicas();
        });
    }

    if (buscaInput) {
        buscaInput.addEventListener("input", function () {
            const termo = buscaInput.value.toLowerCase();
            musicasFiltradas = musicasIniciais.filter(m => m.nome.toLowerCase().includes(termo));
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
        const { livros } = await buscarLivrosAPI();
        grade.innerHTML = "";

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

    let capaBase64 = "";

    if (caixaCapa && inputCapa) {
        caixaCapa.addEventListener("click", function () {
            inputCapa.click();
        });

        inputCapa.addEventListener("change", function () {
            const arquivo = inputCapa.files[0];
            if (!arquivo) return;

            const leitor = new FileReader();
            leitor.onload = function (e) {
                capaBase64 = e.target.result;
                previewCapa.src = capaBase64;
                previewCapa.style.display = "block";
                iconeMaisCapa.style.display = "none";
            };
            leitor.readAsDataURL(arquivo);
        });
    }

    if (caixaPaginas && areaPaginasInterna) {
        caixaPaginas.addEventListener("click", function () {
            iconeMaisPaginas.style.display = "none";
            areaPaginasInterna.style.display = "flex";
        });
    }

    form.addEventListener("submit", async function (evento) {
        evento.preventDefault();

        const dadosLivro = {
            titulo: document.getElementById("tituloLivro").value.trim(),
            subtitulo: document.getElementById("subtituloLivro").value.trim(),
            estado_publicacao: document.getElementById("estadoPublicacao").value.trim(),
            autores: document.getElementById("autoresLivro").value.trim(),
            tags: document.getElementById("tagsLivro").value.trim(),
            sinopse: document.getElementById("sinopseLivro").value.trim(),
            numero_paginas: document.getElementById("numeroPaginas").value || 0,
            conteudo: document.getElementById("conteudoLivro").value.trim(),
            data_lancamento: document.getElementById("dataLancamento").value || null,
            faixa_etaria: document.getElementById("faixaEtaria").value.trim(),
            preco: document.getElementById("precoLivro").value || 0,
            idioma: document.getElementById("idiomaLivro").value.trim(),
            capa: capaBase64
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
            const salvosLocal = JSON.parse(localStorage.getItem("livrosLocais") || "[]");
            salvosLocal.unshift({
                id: Date.now(),
                ...dadosLivro,
                generos: dadosLivro.tags
            });
            localStorage.setItem("livrosLocais", JSON.stringify(salvosLocal));
            alert("Livro salvo localmente (API offline)!");
            window.location.href = "meusLivros_CriarLivro.html";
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
