const API_URL = "http://localhost:3001";

const livrosIniciais = [];

const CLASSES_GENEROS_PADRAO = {
    "sci-fi": "generoSciFi",
    "fantasia": "generoFantasia",
    "ação": "generoAcao",
    "comédia": "generoComedia",
    "terror": "generoTerror",
    "aventura": "generoAventura"
};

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

function obterToken() {
    return sessionStorage.getItem("token") || "";
}

function ehUsuarioAdmin() {
    const usuario = obterUsuarioLogado();
    return Boolean(usuario && usuario.tipo === "admin");
}

function obterHeadersAuth(comJson) {
    const headers = {};
    if (comJson) {
        headers["Content-Type"] = "application/json";
    }
    const token = obterToken();
    if (token) {
        headers["Authorization"] = `Bearer ${token}`;
    }
    return headers;
}

function escaparHtml(texto) {
    return String(texto ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function formatarMoeda(valor) {
    const num = Number(valor || 0);
    return `R$ ${num.toFixed(2).replace(".", ",")}`;
}

function formatarDataHora(dataStr) {
    if (!dataStr) return "";
    const d = new Date(String(dataStr).replace(" ", "T"));
    if (isNaN(d.getTime())) {
        return String(dataStr);
    }
    const dia = String(d.getDate()).padStart(2, "0");
    const mes = String(d.getMonth() + 1).padStart(2, "0");
    const ano = d.getFullYear();
    const hora = String(d.getHours()).padStart(2, "0");
    const min = String(d.getMinutes()).padStart(2, "0");
    return `${dia}/${mes}/${ano} às ${hora}:${min}`;
}

function formatarDataSimples(dataStr) {
    if (!dataStr) return "-";
    const texto = String(dataStr).slice(0, 10);
    const partes = texto.split("-");
    if (partes.length === 3) {
        return `${partes[2]}/${partes[1]}/${partes[0]}`;
    }
    return texto;
}

function verificarLogin() {
    const paginaAtual = window.location.pathname.split("/").pop().toLowerCase();
    const paginasPublicas = ["login.html", "cadastrar.html", "esqueceusenha.html"];

    if (!paginasPublicas.includes(paginaAtual) && !obterUsuarioLogado()) {
        window.location.replace("login.html");
        return false;
    }

    if (paginaAtual === "admin.html" && !ehUsuarioAdmin()) {
        window.location.replace("menuPrincipal.html");
        return false;
    }

    return true;
}

verificarLogin();
window.addEventListener("pageshow", verificarLogin);

function resolverUrlArquivo(url, livroId) {
    if (!url || typeof url !== "string") {
        return "";
    }
    if (url.startsWith("/uploads/livros/") || url.startsWith("/uploads/documentos/")) {
        const token = obterToken();
        const params = new URLSearchParams();
        if (token) params.set("token", token);
        if (livroId) params.set("livroId", String(livroId));
        const qs = params.toString();
        return `${API_URL}${url}${qs ? `?${qs}` : ""}`;
    }
    if (url.startsWith("/uploads/") || url.startsWith("/musicas/")) {
        return `${API_URL}${url}`;
    }
    return url;
}

function atualizarElementosHeaderComUsuario(usuario, notificacoesNaoLidas) {
    const nomeElemento = document.getElementById("nomeUsuarioHeader");
    const iconeUsuario = document.querySelector(".iconeUsuario");
    const linksNav = document.querySelector(".linksNavegacao");

    if (nomeElemento && usuario) {
        nomeElemento.textContent = usuario.nome_completo || "Usuário";
        nomeElemento.title = "Abrir meu perfil";
        nomeElemento.onclick = function () {
            navegarParaPagina("perfil.html");
        };

        let containerInfo = nomeElemento.closest(".infoUsuarioHeaderBox");
        if (!containerInfo && nomeElemento.parentElement) {
            containerInfo = document.createElement("div");
            containerInfo.className = "infoUsuarioHeaderBox";
            nomeElemento.parentElement.insertBefore(containerInfo, nomeElemento);
            containerInfo.appendChild(nomeElemento);
        }

        if (containerInfo) {
            let badgesLinha = containerInfo.querySelector(".badgesHeaderLinha");
            if (!badgesLinha) {
                badgesLinha = document.createElement("div");
                badgesLinha.className = "badgesHeaderLinha";
                containerInfo.appendChild(badgesLinha);
            }

            let htmlBadges = "";
            if (usuario.tipo === "admin") {
                htmlBadges += `<span class="badgeTipoConta admin">Admin</span>`;
            }
            htmlBadges += `<a class="saldoHeaderPill" href="perfil.html#carteira" title="Ir para carteira">${formatarMoeda(usuario.saldo || 0)}</a>`;
            if (notificacoesNaoLidas && Number(notificacoesNaoLidas) > 0) {
                htmlBadges += `<a class="badgeNotifHeader" href="perfil.html" title="Notificações não lidas">${notificacoesNaoLidas} aviso(s)</a>`;
            }
            badgesLinha.innerHTML = htmlBadges;
        }
    }

    if (iconeUsuario && usuario && usuario.foto_perfil) {
        iconeUsuario.src = resolverUrlArquivo(usuario.foto_perfil);
    }

    if (linksNav && usuario && usuario.tipo === "admin") {
        const jaExiste = linksNav.querySelector('a[href="admin.html"]');
        if (!jaExiste) {
            const linkAdmin = document.createElement("a");
            linkAdmin.className = "linkNav linkNavAdmin";
            linkAdmin.href = "admin.html";
            linkAdmin.textContent = "Painel Admin";
            linksNav.appendChild(linkAdmin);
        }
    }
}

async function sincronizarSessaoUsuario() {
    const usuarioLocal = obterUsuarioLogado();
    const token = obterToken();
    if (!usuarioLocal || !token) return usuarioLocal;

    try {
        const resposta = await fetch(`${API_URL}/usuarios/me`, {
            headers: obterHeadersAuth(false)
        });
        if (!resposta.ok) {
            if (resposta.status === 401) {
                pararMusicaGlobal();
                sessionStorage.removeItem("usuarioLogado");
                sessionStorage.removeItem("token");
                window.location.replace("login.html");
            }
            return usuarioLocal;
        }
        const dados = await resposta.json();
        const atualizado = {
            ...usuarioLocal,
            id: dados.id,
            nome_completo: dados.nome_completo,
            cpf: dados.cpf,
            email: dados.email,
            telefone: dados.telefone,
            data_nascimento: dados.data_nascimento,
            tipo: dados.tipo || "usuario",
            saldo: Number(dados.saldo || 0),
            foto_perfil: dados.foto_perfil || null
        };
        salvarUsuarioLogado(atualizado);
        atualizarElementosHeaderComUsuario(atualizado, dados.notificacoes_nao_lidas || 0);
        return atualizado;
    } catch (erro) {
        return usuarioLocal;
    }
}

function preencherCabecalhoUsuario() {
    const iconeUsuario = document.querySelector(".iconeUsuario");
    const btnSair = document.getElementById("btnSair");
    const usuario = obterUsuarioLogado();

    if (usuario) {
        atualizarElementosHeaderComUsuario(usuario, 0);
        sincronizarSessaoUsuario();
    }

    if (iconeUsuario) {
        iconeUsuario.title = "Clique para alterar sua foto de perfil";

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
            const fotoGrande = document.getElementById("perfilFotoGrande");
            if (fotoGrande) fotoGrande.src = dataUrl;

            const usuarioAtual = obterUsuarioLogado();
            if (!usuarioAtual) return;

            if (usuarioAtual.id) {
                try {
                    const resposta = await fetch(`${API_URL}/usuarios/${usuarioAtual.id}`, {
                        method: "PUT",
                        headers: obterHeadersAuth(true),
                        body: JSON.stringify({ foto_perfil: dataUrl })
                    });
                    if (resposta.ok) {
                        const dados = await resposta.json();
                        usuarioAtual.foto_perfil = dados.foto_perfil || dataUrl;
                        salvarUsuarioLogado(usuarioAtual);
                        if (dados.foto_perfil) {
                            const urlFoto = resolverUrlArquivo(dados.foto_perfil);
                            iconeUsuario.src = urlFoto;
                            if (fotoGrande) fotoGrande.src = urlFoto;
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
            pararMusicaGlobal();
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
        const resposta = await fetch(url, {
            headers: obterHeadersAuth(false)
        });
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

    const etiqueta = document.createElement("span");
    if (livro.possui_acesso) {
        etiqueta.className = "cardPrecoEtiqueta liberado";
        if (livro.eh_autor) {
            etiqueta.textContent = "Seu livro";
        } else if (livro.eh_admin && !livro.comprado) {
            etiqueta.textContent = "Acesso Admin";
        } else {
            etiqueta.textContent = "Adquirido";
        }
    } else {
        etiqueta.className = "cardPrecoEtiqueta";
        etiqueta.textContent = formatarMoeda(livro.preco || 0);
    }
    card.appendChild(etiqueta);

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
                    <button id="btnTelaCheiaLeitor" class="btnTelaCheiaLeitor" type="button" title="Atalho: tecla F">⛶ Tela Cheia</button>
                    <button id="btnFecharLeitor" class="btnFecharLeitor" type="button">X</button>
                </div>
            </div>
            <div id="leitorCorpo" class="leitorCorpo"></div>
        </div>
    `;
    document.body.appendChild(leitor);

    const btnTelaCheia = document.getElementById("btnTelaCheiaLeitor");

    function atualizarBotaoTelaCheia() {
        const ativo = leitor.classList.contains("telaCheia");
        btnTelaCheia.textContent = ativo ? "✕ Sair da Tela Cheia" : "⛶ Tela Cheia";
    }

    function sairTelaCheia() {
        leitor.classList.remove("telaCheia");
        if (document.fullscreenElement) {
            document.exitFullscreen().catch(function () {});
        }
        atualizarBotaoTelaCheia();
    }

    function alternarTelaCheia() {
        const ativando = !leitor.classList.contains("telaCheia");
        if (ativando) {
            leitor.classList.add("telaCheia");
            if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
                document.documentElement.requestFullscreen().catch(function () {});
            }
        } else {
            sairTelaCheia();
        }
        atualizarBotaoTelaCheia();
    }

    function fechar() {
        sairTelaCheia();
        leitor.classList.remove("aberto");
        if (limparTecladoLeitor) {
            limparTecladoLeitor();
            limparTecladoLeitor = null;
        }
    }

    leitor._alternarTelaCheia = alternarTelaCheia;
    leitor._sairTelaCheia = sairTelaCheia;
    leitor._fechar = fechar;

    btnTelaCheia.addEventListener("click", alternarTelaCheia);
    document.getElementById("btnFecharLeitor").addEventListener("click", fechar);
    leitor.addEventListener("click", function (evento) {
        if (evento.target === leitor) {
            fechar();
        }
    });

    document.addEventListener("fullscreenchange", function () {
        if (!document.fullscreenElement && leitor.classList.contains("telaCheia")) {
            leitor.classList.remove("telaCheia");
            atualizarBotaoTelaCheia();
        }
    });

    return leitor;
}

async function abrirLeitorLivro(livro) {
    if (!livro || !livro.id) {
        alert("Livro inválido.");
        return;
    }

    let conteudoCarregado = "";
    let tituloLivro = livro.titulo || livro["título"] || livro.nome_Livros || "Livro";

    try {
        const resposta = await fetch(`${API_URL}/livros/${livro.id}/ler`, {
            headers: obterHeadersAuth(false)
        });
        const dados = await resposta.json();
        if (!resposta.ok) {
            alert(dados.mensagem || "Acesso negado. Compre este livro para desbloquear a leitura.");
            return;
        }
        conteudoCarregado = dados.conteudo || "";
        tituloLivro = dados.titulo || tituloLivro;
    } catch (erro) {
        alert("Não foi possível carregar o conteúdo do livro no servidor.");
        return;
    }

    const leitor = garantirModalLeitor();
    const tituloEl = document.getElementById("leitorTitulo");
    const contadorEl = document.getElementById("leitorContador");
    const corpoEl = document.getElementById("leitorCorpo");

    tituloEl.textContent = tituloLivro;
    contadorEl.textContent = "";
    corpoEl.innerHTML = "";

    if (limparTecladoLeitor) {
        limparTecladoLeitor();
        limparTecladoLeitor = null;
    }

    const info = interpretarConteudoLivro(conteudoCarregado);

    if (info.tipo === "imagens" && Array.isArray(info.paginas) && info.paginas.length > 0) {
        const paginas = info.paginas.map(url => resolverUrlArquivo(url, livro.id));
        let indice = 0;
        let nivelZoom = 100;

        corpoEl.innerHTML = `
            <div id="leitorAreaImagens" class="leitorAreaImagens">
                <div id="zonaVoltarPagina" class="leitorZonaCliqueEsq" title="Página anterior"></div>
                <img id="leitorImagemAtual" class="leitorPaginaImagem" src="" alt="Página do livro">
                <div id="zonaAvancarPagina" class="leitorZonaCliqueDir" title="Próxima página"></div>
            </div>
            <div class="leitorControlesLivro">
                <button id="btnPaginaAnterior" class="btnPaginaLivro" type="button">← Página Anterior</button>
                <span id="leitorIndicadorBaixo" class="leitorContador"></span>
                <button id="btnProximaPagina" class="btnPaginaLivro" type="button">Próxima Página →</button>
                <div class="leitorControlesZoom">
                    <button id="btnZoomMenos" class="btnZoomLeitor" type="button" title="Diminuir zoom (−)">−</button>
                    <button id="btnZoomReset" class="btnZoomLeitor" type="button" title="Ajustar à tela (0)">100%</button>
                    <button id="btnZoomMais" class="btnZoomLeitor" type="button" title="Aumentar zoom (+)">+</button>
                </div>
            </div>
        `;

        const areaImgEl = document.getElementById("leitorAreaImagens");
        const imgEl = document.getElementById("leitorImagemAtual");
        const btnAnt = document.getElementById("btnPaginaAnterior");
        const btnProx = document.getElementById("btnProximaPagina");
        const indBaixo = document.getElementById("leitorIndicadorBaixo");
        const btnZoomReset = document.getElementById("btnZoomReset");

        function aplicarZoom() {
            btnZoomReset.textContent = `${nivelZoom}%`;
            if (nivelZoom <= 100) {
                areaImgEl.classList.remove("comZoom");
                imgEl.style.height = "";
                imgEl.style.width = "";
            } else {
                areaImgEl.classList.add("comZoom");
                imgEl.style.height = `${nivelZoom}%`;
                imgEl.style.width = "auto";
            }
        }

        function atualizarPagina() {
            imgEl.src = paginas[indice];
            const textoCont = `Página ${indice + 1} de ${paginas.length}`;
            contadorEl.textContent = textoCont;
            indBaixo.textContent = textoCont;
            btnAnt.disabled = indice === 0;
            btnProx.disabled = indice === paginas.length - 1;
            areaImgEl.scrollTop = 0;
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

        document.getElementById("btnZoomMais").addEventListener("click", function () {
            nivelZoom = Math.min(250, nivelZoom + 25);
            aplicarZoom();
        });
        document.getElementById("btnZoomMenos").addEventListener("click", function () {
            nivelZoom = Math.max(100, nivelZoom - 25);
            aplicarZoom();
        });
        btnZoomReset.addEventListener("click", function () {
            nivelZoom = 100;
            aplicarZoom();
        });

        function aoPressionarTecla(e) {
            if (e.key === "ArrowLeft") voltar();
            if (e.key === "ArrowRight") avancar();
            if (e.key === "f" || e.key === "F") {
                if (leitor._alternarTelaCheia) leitor._alternarTelaCheia();
            }
            if (e.key === "+" || e.key === "=") {
                nivelZoom = Math.min(250, nivelZoom + 25);
                aplicarZoom();
            }
            if (e.key === "-") {
                nivelZoom = Math.max(100, nivelZoom - 25);
                aplicarZoom();
            }
            if (e.key === "0") {
                nivelZoom = 100;
                aplicarZoom();
            }
            if (e.key === "Escape") {
                if (leitor.classList.contains("telaCheia")) {
                    if (leitor._sairTelaCheia) leitor._sairTelaCheia();
                } else if (leitor._fechar) {
                    leitor._fechar();
                }
            }
        }

        document.addEventListener("keydown", aoPressionarTecla);
        limparTecladoLeitor = function () {
            document.removeEventListener("keydown", aoPressionarTecla);
        };

        aplicarZoom();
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
        iframe.src = resolverUrlArquivo(info.arquivoUrl, livro.id);
        corpoEl.appendChild(iframe);
    } else {
        contadorEl.textContent = info.nome ? `Documento: ${info.nome}` : "Leitura contínua";
        const areaDoc = document.createElement("div");
        areaDoc.className = "leitorAreaDocumento";

        const folha = document.createElement("div");
        folha.className = "leitorFolhaDocumento";

        let blocosDoc = Array.isArray(info.blocos) ? info.blocos : [];
        let textoFinal = info.texto || "";

        if (blocosDoc.length === 0 && info.blocosUrl) {
            folha.textContent = "Carregando documento...";
            areaDoc.appendChild(folha);
            corpoEl.appendChild(areaDoc);
            try {
                const respBlocos = await fetch(resolverUrlArquivo(info.blocosUrl, livro.id), {
                    headers: obterHeadersAuth(false)
                });
                if (respBlocos.ok) {
                    blocosDoc = await respBlocos.json();
                }
            } catch (erro) {
                blocosDoc = [];
            }
            folha.textContent = "";
        } else if (blocosDoc.length === 0 && !textoFinal && info.textoUrl) {
            folha.textContent = "Carregando documento...";
            areaDoc.appendChild(folha);
            corpoEl.appendChild(areaDoc);
            try {
                const respTexto = await fetch(resolverUrlArquivo(info.textoUrl, livro.id), {
                    headers: obterHeadersAuth(false)
                });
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

        if (blocosDoc.length > 0) {
            blocosDoc.forEach(function (bloco) {
                if (bloco.tipo === "imagem" && bloco.url) {
                    const divImg = document.createElement("div");
                    divImg.className = "leitorImagemDocBox";
                    const img = document.createElement("img");
                    img.className = "leitorImagemDoc";
                    img.src = resolverUrlArquivo(bloco.url, livro.id);
                    img.alt = "Imagem do documento";
                    divImg.appendChild(img);
                    folha.appendChild(divImg);
                } else if (bloco.tipo === "texto" && bloco.valor) {
                    const p = document.createElement("p");
                    p.textContent = bloco.valor;
                    folha.appendChild(p);
                }
            });
        } else if (textoFinal && textoFinal.trim()) {
            const blocos = textoFinal.split(/\n{2,}/);
            blocos.forEach(function (bloco) {
                const p = document.createElement("p");
                p.textContent = bloco.trim();
                folha.appendChild(p);
            });
        } else {
            const pAviso = document.createElement("p");
            pAviso.textContent = "Este livro ainda não possui conteúdo de texto/imagens anexado.";
            folha.appendChild(pAviso);
        }

        if (info.arquivoUrl) {
            const divDown = document.createElement("div");
            divDown.className = "leitorAcaoDownload";
            const linkDown = document.createElement("a");
            linkDown.href = resolverUrlArquivo(info.arquivoUrl, livro.id);
            linkDown.download = info.nome || "documento";
            linkDown.target = "_blank";
            linkDown.textContent = `Baixar documento original (${info.nome || info.formato})`;
            divDown.appendChild(linkDown);
            areaDoc.appendChild(divDown);
        }
    }

    if (!limparTecladoLeitor) {
        function aoPressionarTeclaDoc(e) {
            if (e.key === "f" || e.key === "F") {
                if (leitor._alternarTelaCheia) leitor._alternarTelaCheia();
            }
            if (e.key === "Escape") {
                if (leitor.classList.contains("telaCheia")) {
                    if (leitor._sairTelaCheia) leitor._sairTelaCheia();
                } else if (leitor._fechar) {
                    leitor._fechar();
                }
            }
        }
        document.addEventListener("keydown", aoPressionarTeclaDoc);
        limparTecladoLeitor = function () {
            document.removeEventListener("keydown", aoPressionarTeclaDoc);
        };
    }

    leitor.classList.add("aberto");
}

async function abrirModalLivro(livroInicial, opcoes = {}) {
    const modal = document.getElementById("modalLivro");
    if (!modal) return;

    let livro = { ...livroInicial };

    if (livro.id) {
        try {
            const resp = await fetch(`${API_URL}/livros/${livro.id}`, {
                headers: obterHeadersAuth(false)
            });
            if (resp.ok) {
                const detalhe = await resp.json();
                livro = { ...livro, ...detalhe };
            }
        } catch (erro) {
            console.error(erro);
        }
    }

    const usuario = obterUsuarioLogado();
    const saldoUsuario = usuario ? Number(usuario.saldo || 0) : 0;

    const titulo = livro.titulo || livro["título"] || livro.nome_Livros || "Livro";
    const subtitulo = livro.subtitulo || "";
    const autores = livro.autores || livro.nome_Autores || "Não informado";
    const generos = livro.generos || "Não informado";
    const paginas = livro.numero_paginas || 0;
    const idioma = livro.idioma || "Português";
    const faixa = livro.faixa_etaria || "Livre";
    const precoNum = Number(livro.preco || 0);
    const sinopse = livro.sinopse || "Sem sinopse cadastrada.";
    const formatoLeitura = livro.formato_leitura || "Conteúdo digital.";
    const possuiAcesso = Boolean(livro.possui_acesso || ehUsuarioAdmin());

    const capaUrl = resolverUrlArquivo(livro.capa);
    const corpo = document.getElementById("modalLivroCorpo");

    let acoesHtml = "";
    if (possuiAcesso) {
        acoesHtml = `
            <div style="margin-top: 16px; display: flex; gap: 12px; flex-wrap: wrap; align-items: center;">
                <button id="btnAbrirLeitorModal" class="btnSalvarLivro" type="button">
                    ${livro.eh_admin && !livro.comprado && !livro.eh_autor ? "Ler Livro (Admin)" : "Ler Livro"}
                </button>
                ${opcoes.idEmprestimo
                    ? `<button id="btnDevolverLivroModal" class="btnVoltarLivro" type="button">Finalizar Leitura</button>`
                    : `<button id="btnLerLivroModal" class="btnVoltarLivro" type="button">Adicionar em Lendo</button>`
                }
            </div>
        `;
    } else {
        const saldoInsuficiente = saldoUsuario < precoNum;
        acoesHtml = `
            <div class="avisoPaywallBox">
                <p><strong>Leitura bloqueada:</strong> Compre este livro para liberar o acesso completo ao conteúdo.</p>
                <p style="margin-top: 4px;">Seu saldo atual: <strong>${formatarMoeda(saldoUsuario)}</strong></p>
            </div>
            <div style="margin-top: 14px; display: flex; gap: 12px; flex-wrap: wrap; align-items: center;">
                <button id="btnComprarLivroModal" class="btnComprarLivro" type="button">
                    Comprar Livro (${formatarMoeda(precoNum)})
                </button>
                ${saldoInsuficiente
                    ? `<a class="btnVoltarLivro btnMenor" href="perfil.html#carteira">Adicionar Saldo</a>`
                    : ""
                }
            </div>
            <p id="statusCompraLivroModal" class="avisoStatus" style="margin-top: 8px;"></p>
        `;
    }

    corpo.innerHTML = `
        ${capaUrl ? `<img class="modalCapa" src="${escaparHtml(capaUrl)}" alt="${escaparHtml(titulo)}">` : ""}
        <h2>${escaparHtml(titulo)}</h2>
        ${subtitulo ? `<p class="modalTexto"><strong>Subtítulo:</strong> ${escaparHtml(subtitulo)}</p>` : ""}
        <p class="modalTexto"><strong>Autor(es):</strong> ${escaparHtml(autores)}</p>
        <p class="modalTexto"><strong>Gênero(s):</strong> ${escaparHtml(generos)}</p>
        <p class="modalTexto"><strong>Páginas:</strong> ${escaparHtml(paginas)} | <strong>Idioma:</strong> ${escaparHtml(idioma)} | <strong>Classificação:</strong> ${escaparHtml(faixa)}</p>
        <p class="modalTexto"><strong>Preço:</strong> ${formatarMoeda(precoNum)}</p>
        <p class="modalTexto"><strong>Sinopse:</strong> ${escaparHtml(sinopse)}</p>
        <p class="modalTexto"><strong>Formato de leitura:</strong> ${escaparHtml(formatoLeitura)}</p>
        ${acoesHtml}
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
            const ok = await iniciarLeituraLivro(livro);
            if (ok) {
                modal.classList.remove("aberto");
                abrirLeitorLivro(livro);
            }
        });
    }

    const btnDevolver = document.getElementById("btnDevolverLivroModal");
    if (btnDevolver && opcoes.onDevolver) {
        btnDevolver.addEventListener("click", async function () {
            await opcoes.onDevolver(opcoes.idEmprestimo);
            modal.classList.remove("aberto");
        });
    }

    const btnComprar = document.getElementById("btnComprarLivroModal");
    if (btnComprar) {
        btnComprar.addEventListener("click", async function () {
            const statusEl = document.getElementById("statusCompraLivroModal");
            btnComprar.disabled = true;
            btnComprar.textContent = "Processando...";
            if (statusEl) statusEl.textContent = "";

            try {
                const resposta = await fetch(`${API_URL}/livros/${livro.id}/comprar`, {
                    method: "POST",
                    headers: obterHeadersAuth(true)
                });
                const dados = await resposta.json();

                if (!resposta.ok) {
                    if (statusEl) {
                        statusEl.style.color = "#b30000";
                        statusEl.textContent = dados.mensagem || "Não foi possível concluir a compra.";
                    }
                    btnComprar.disabled = false;
                    btnComprar.textContent = `Comprar Livro (${formatarMoeda(precoNum)})`;
                    return;
                }

                const usuarioAtual = obterUsuarioLogado();
                if (usuarioAtual) {
                    usuarioAtual.saldo = Number(dados.saldo ?? usuarioAtual.saldo ?? 0);
                    salvarUsuarioLogado(usuarioAtual);
                    atualizarElementosHeaderComUsuario(usuarioAtual, 0);
                }

                alert(dados.mensagem || "Livro comprado com sucesso!");
                livro.comprado = true;
                livro.possui_acesso = true;
                if (typeof opcoes.onAtualizarLista === "function") {
                    opcoes.onAtualizarLista();
                }
                abrirModalLivro(livro, opcoes);
            } catch (erro) {
                if (statusEl) {
                    statusEl.style.color = "#b30000";
                    statusEl.textContent = "Erro de conexão com o servidor.";
                }
                btnComprar.disabled = false;
                btnComprar.textContent = `Comprar Livro (${formatarMoeda(precoNum)})`;
            }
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
            headers: obterHeadersAuth(true),
            body: JSON.stringify({
                data_emprestimo: formatarDataISO(hoje),
                data_devolucao: formatarDataISO(daqui14Dias),
                usuarios_id: usuario.id,
                livros_id: livro.id
            })
        });

        const dados = await resposta.json();
        if (!resposta.ok) {
            alert(dados.mensagem || "Você não tem acesso a este livro.");
            return false;
        }

        alert("Livro adicionado à sua lista 'Lendo'!");
        return true;
    } catch (erro) {
        alert("Erro ao adicionar livro em 'Lendo'. Verifique o servidor.");
        return false;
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
                const resp = await fetch(`${API_URL}/emprestimos/usuario/${usuario.id}`, {
                    headers: obterHeadersAuth(false)
                });
                if (resp.ok) emprestimosMenu = await resp.json();
            }
        } catch (erro) {
            emprestimosMenu = [];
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
                        numero_paginas: emp.numero_paginas,
                        faixa_etaria: emp.faixa_etaria,
                        preco: emp.preco,
                        possui_acesso: true
                    }, { idEmprestimo: emp.id_Emprestimos });
                });
                containerContinuar.appendChild(tag);
            });
        }
    }

    iniciarPlayerMusicas();
    iniciarSolicitacaoMusica();
}

function iniciarSolicitacaoMusica() {
    const btnAbrir = document.getElementById("btnAbrirSolicitarMusica");
    const modal = document.getElementById("modalSolicitarMusica");
    const btnFechar = document.getElementById("btnFecharModalMusica");
    const form = document.getElementById("formSolicitarMusica");
    const statusEl = document.getElementById("statusSolicitarMusica");
    const listaEl = document.getElementById("listaMinhasSolicitacoesMusicas");
    if (!btnAbrir || !modal || !form) return;

    async function carregarMinhasSolicitacoes() {
        if (!listaEl) return;
        listaEl.innerHTML = `<p class="avisoStatus">Carregando...</p>`;
        try {
            const resp = await fetch(`${API_URL}/musicas/minhas-solicitacoes`, {
                headers: obterHeadersAuth(false)
            });
            if (!resp.ok) throw new Error();
            const lista = await resp.json();
            listaEl.innerHTML = "";
            if (lista.length === 0) {
                listaEl.innerHTML = `<p class="avisoStatus">Nenhuma solicitação enviada ainda.</p>`;
                return;
            }
            lista.forEach(function (item) {
                const div = document.createElement("div");
                div.className = "itemStatusSolicitacao";
                div.innerHTML = `
                    <span><strong>${escaparHtml(item.titulo)}</strong> (${escaparHtml(item.nome_arquivo)})</span>
                    <span class="statusPill ${escaparHtml(item.status)}">${escaparHtml(item.status)}</span>
                `;
                listaEl.appendChild(div);
            });
        } catch (erro) {
            listaEl.innerHTML = `<p class="avisoStatus">Não foi possível carregar suas solicitações.</p>`;
        }
    }

    btnAbrir.addEventListener("click", function () {
        if (statusEl) statusEl.textContent = "";
        modal.classList.add("aberto");
        carregarMinhasSolicitacoes();
    });

    if (btnFechar) {
        btnFechar.addEventListener("click", function () {
            modal.classList.remove("aberto");
        });
    }

    modal.addEventListener("click", function (e) {
        if (e.target === modal) modal.classList.remove("aberto");
    });

    form.addEventListener("submit", async function (e) {
        e.preventDefault();
        const titulo = document.getElementById("tituloMusicaSolicitada").value.trim();
        const inputArq = document.getElementById("arquivoMusicaSolicitada");
        const arquivo = inputArq.files[0];
        if (!titulo || !arquivo) return;

        const btnSubmit = form.querySelector('button[type="submit"]');
        if (btnSubmit) {
            btnSubmit.disabled = true;
            btnSubmit.textContent = "Enviando...";
        }
        if (statusEl) {
            statusEl.style.color = "#333333";
            statusEl.textContent = "Enviando arquivo de áudio...";
        }

        try {
            const arquivo_base64 = await lerArquivoComoDataUrl(arquivo);
            const resp = await fetch(`${API_URL}/musicas/solicitar`, {
                method: "POST",
                headers: obterHeadersAuth(true),
                body: JSON.stringify({
                    titulo,
                    nome_arquivo: arquivo.name,
                    arquivo_base64
                })
            });
            const dados = await resp.json();
            if (!resp.ok) {
                if (statusEl) {
                    statusEl.style.color = "#b30000";
                    statusEl.textContent = dados.mensagem || "Erro ao enviar solicitação.";
                }
            } else {
                if (statusEl) {
                    statusEl.style.color = "#1b6b28";
                    statusEl.textContent = dados.mensagem || "Solicitação enviada!";
                }
                form.reset();
                carregarMinhasSolicitacoes();
            }
        } catch (erro) {
            if (statusEl) {
                statusEl.style.color = "#b30000";
                statusEl.textContent = "Erro de conexão ao enviar música.";
            }
        } finally {
            if (btnSubmit) {
                btnSubmit.disabled = false;
                btnSubmit.textContent = "Enviar para Análise";
            }
        }
    });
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

const CHAVE_ESTADO_MUSICA = "estadoPlayerMusicaSite";

const playerGlobalSite = {
    audio: new Audio(),
    todasMusicas: [],
    musicasFiltradas: [],
    indiceAtual: 0,
    urlCarregada: "",
    nomeAtual: "",
    arrastandoBarra: false,
    arrastandoMini: false,
    inicializadoEventos: false,
    minimizado: false,
    ultimoSalvo: 0,
    uiPrincipal: null
};

playerGlobalSite.audio.preload = "metadata";

function ehPaginaPublicaAtual(caminho) {
    const pagina = (caminho || window.location.pathname).split("/").pop().toLowerCase();
    return ["login.html", "cadastrar.html", "esqueceusenha.html"].includes(pagina);
}

function salvarEstadoMusica(forcar) {
    const agora = Date.now();
    if (!forcar && agora - playerGlobalSite.ultimoSalvo < 900) {
        return;
    }
    playerGlobalSite.ultimoSalvo = agora;

    if (!playerGlobalSite.urlCarregada) {
        sessionStorage.removeItem(CHAVE_ESTADO_MUSICA);
        return;
    }

    try {
        sessionStorage.setItem(CHAVE_ESTADO_MUSICA, JSON.stringify({
            url: playerGlobalSite.urlCarregada,
            nome: playerGlobalSite.nomeAtual,
            tempo: playerGlobalSite.audio.currentTime || 0,
            tocando: !playerGlobalSite.audio.paused,
            volume: playerGlobalSite.audio.volume,
            minimizado: playerGlobalSite.minimizado
        }));
    } catch (erro) {
        console.error(erro);
    }
}

function pararMusicaGlobal() {
    playerGlobalSite.audio.pause();
    playerGlobalSite.audio.removeAttribute("src");
    playerGlobalSite.audio.load();
    playerGlobalSite.urlCarregada = "";
    playerGlobalSite.nomeAtual = "";
    sessionStorage.removeItem(CHAVE_ESTADO_MUSICA);
    atualizarMiniPlayerUI();
    if (playerGlobalSite.uiPrincipal) {
        playerGlobalSite.uiPrincipal.renderizarMusicas();
    }
}

async function carregarListaMusicasGlobal(forcarRecarregar) {
    if (!forcarRecarregar && playerGlobalSite.todasMusicas.length > 0) {
        return playerGlobalSite.todasMusicas;
    }

    try {
        const resposta = await fetch(`${API_URL}/musicas`);
        if (!resposta.ok) {
            throw new Error("Erro ao carregar músicas da API");
        }
        playerGlobalSite.todasMusicas = await resposta.json();
    } catch (erro) {
        if (playerGlobalSite.todasMusicas.length === 0) {
            playerGlobalSite.todasMusicas = [
                {
                    nome: "Musica para estudar e jogar(Músicas LO-FI) - 320",
                    arquivo: "Musica para estudar e jogar(Músicas LO-FI) - 320.MP3",
                    url: "../musicas/Musica%20para%20estudar%20e%20jogar(M%C3%BAsicas%20LO-FI)%20-%20320.MP3"
                }
            ];
        }
    }

    if (playerGlobalSite.musicasFiltradas.length === 0 || !playerGlobalSite.uiPrincipal) {
        playerGlobalSite.musicasFiltradas = [...playerGlobalSite.todasMusicas];
    }

    return playerGlobalSite.todasMusicas;
}

function obterListaReproducaoAtual() {
    if (playerGlobalSite.musicasFiltradas.length > 0) {
        return playerGlobalSite.musicasFiltradas;
    }
    return playerGlobalSite.todasMusicas;
}

function tocarMusicaGlobalPorIndice(indice, iniciarReproducao) {
    const lista = obterListaReproducaoAtual();
    if (lista.length === 0) return;

    const indiceSeguro = ((indice % lista.length) + lista.length) % lista.length;
    playerGlobalSite.indiceAtual = indiceSeguro;

    const musica = lista[indiceSeguro];
    if (!musica) return;

    const urlCompleta = resolverUrlArquivo(musica.url);
    if (playerGlobalSite.urlCarregada !== urlCompleta) {
        playerGlobalSite.audio.src = urlCompleta;
        playerGlobalSite.urlCarregada = urlCompleta;
        playerGlobalSite.nomeAtual = musica.nome;
        if (playerGlobalSite.uiPrincipal && playerGlobalSite.uiPrincipal.progresso) {
            playerGlobalSite.uiPrincipal.progresso.value = 0;
        }
        const miniProg = document.getElementById("miniPlayerProgresso");
        if (miniProg) miniProg.value = 0;
    }

    if (iniciarReproducao) {
        playerGlobalSite.audio.play().catch(function (erro) {
            console.error(erro);
        });
    }

    salvarEstadoMusica(true);
    atualizarMiniPlayerUI();
    if (playerGlobalSite.uiPrincipal) {
        playerGlobalSite.uiPrincipal.renderizarMusicas();
    }
}

function alternarPlayPauseGlobal() {
    const lista = obterListaReproducaoAtual();
    if (lista.length === 0) return;
    if (!playerGlobalSite.urlCarregada) {
        tocarMusicaGlobalPorIndice(playerGlobalSite.indiceAtual, true);
        return;
    }
    if (playerGlobalSite.audio.paused) {
        playerGlobalSite.audio.play().catch(function (erro) {
            console.error(erro);
        });
    } else {
        playerGlobalSite.audio.pause();
    }
}

function proximaMusicaGlobal() {
    const lista = obterListaReproducaoAtual();
    if (lista.length === 0) return;
    const idxAtual = lista.findIndex(m => resolverUrlArquivo(m.url) === playerGlobalSite.urlCarregada);
    const proximo = idxAtual >= 0 ? idxAtual + 1 : playerGlobalSite.indiceAtual + 1;
    tocarMusicaGlobalPorIndice(proximo, true);
}

function anteriorMusicaGlobal() {
    const lista = obterListaReproducaoAtual();
    if (lista.length === 0) return;
    const idxAtual = lista.findIndex(m => resolverUrlArquivo(m.url) === playerGlobalSite.urlCarregada);
    const anterior = idxAtual >= 0 ? idxAtual - 1 : playerGlobalSite.indiceAtual - 1;
    tocarMusicaGlobalPorIndice(anterior, true);
}

function garantirMiniPlayerGlobal() {
    let mini = document.getElementById("miniPlayerGlobal");
    if (mini) return mini;

    mini = document.createElement("aside");
    mini.id = "miniPlayerGlobal";
    mini.className = "miniPlayerGlobal";
    mini.innerHTML = `
        <div class="miniPlayerTopo">
            <div class="miniPlayerTituloBox">
                <span id="miniPlayerTitulo" class="miniPlayerTitulo">Música</span>
                <span id="miniPlayerTempo" class="miniPlayerTempo">00:00 / 00:00</span>
            </div>
            <div class="miniPlayerAcoesTopo">
                <button id="btnMiniMinimizar" class="btnMiniJanela" type="button" title="Minimizar / Expandir">−</button>
                <button id="btnMiniFechar" class="btnMiniJanela" type="button" title="Parar música">X</button>
            </div>
        </div>
        <div class="miniPlayerCorpo">
            <input id="miniPlayerProgresso" class="miniPlayerProgresso" type="range" min="0" max="100" value="0">
            <div class="miniPlayerControles">
                <div class="miniPlayerBotoes">
                    <button id="btnMiniAnterior" class="btnMiniControle" type="button" title="Anterior">⏮</button>
                    <button id="btnMiniPlay" class="btnMiniControle principal" type="button" title="Tocar / Pausar">▶</button>
                    <button id="btnMiniProxima" class="btnMiniControle" type="button" title="Próxima">⏭</button>
                </div>
                <div class="miniPlayerVolumeBox">
                    <span>Vol</span>
                    <input id="miniPlayerVolume" class="miniPlayerVolume" type="range" min="0" max="1" step="0.05" value="1">
                </div>
            </div>
        </div>
    `;
    document.body.appendChild(mini);

    document.getElementById("btnMiniPlay").addEventListener("click", alternarPlayPauseGlobal);
    document.getElementById("btnMiniAnterior").addEventListener("click", anteriorMusicaGlobal);
    document.getElementById("btnMiniProxima").addEventListener("click", proximaMusicaGlobal);

    document.getElementById("btnMiniMinimizar").addEventListener("click", function () {
        playerGlobalSite.minimizado = !playerGlobalSite.minimizado;
        atualizarMiniPlayerUI();
        salvarEstadoMusica(true);
    });

    document.getElementById("btnMiniFechar").addEventListener("click", function () {
        pararMusicaGlobal();
    });

    const miniProg = document.getElementById("miniPlayerProgresso");
    miniProg.addEventListener("mousedown", function () {
        playerGlobalSite.arrastandoMini = true;
    });
    miniProg.addEventListener("mouseup", function () {
        playerGlobalSite.arrastandoMini = false;
    });
    miniProg.addEventListener("input", function () {
        if (playerGlobalSite.audio.duration) {
            playerGlobalSite.audio.currentTime = (Number(miniProg.value) / 100) * playerGlobalSite.audio.duration;
            atualizarTempoGlobalUI();
        }
    });

    const miniVol = document.getElementById("miniPlayerVolume");
    miniVol.addEventListener("input", function () {
        playerGlobalSite.audio.volume = Number(miniVol.value);
        salvarEstadoMusica(true);
    });

    return mini;
}

function atualizarTempoGlobalUI() {
    const audio = playerGlobalSite.audio;
    const atual = formatarTempoAudio(audio.currentTime);
    const total = formatarTempoAudio(audio.duration);
    const textoTempo = audio.duration ? `${atual} / ${total}` : atual;

    if (playerGlobalSite.uiPrincipal) {
        playerGlobalSite.uiPrincipal.atualizarTempoNaLista(textoTempo);
        if (!playerGlobalSite.arrastandoBarra && playerGlobalSite.uiPrincipal.progresso && audio.duration) {
            playerGlobalSite.uiPrincipal.progresso.value = (audio.currentTime / audio.duration) * 100;
        }
    }

    const miniTempo = document.getElementById("miniPlayerTempo");
    if (miniTempo) {
        miniTempo.textContent = textoTempo;
    }

    const miniProg = document.getElementById("miniPlayerProgresso");
    if (miniProg && !playerGlobalSite.arrastandoMini && audio.duration) {
        miniProg.value = (audio.currentTime / audio.duration) * 100;
    }
}

function atualizarMiniPlayerUI() {
    if (ehPaginaPublicaAtual()) {
        const miniExistente = document.getElementById("miniPlayerGlobal");
        if (miniExistente) miniExistente.classList.remove("visivel");
        return;
    }

    const temPlayerPrincipalNaTela = Boolean(document.getElementById("listaMusicasPlayer"));
    if (!playerGlobalSite.urlCarregada) {
        const miniExistente = document.getElementById("miniPlayerGlobal");
        if (miniExistente) miniExistente.classList.remove("visivel");
        return;
    }

    const mini = garantirMiniPlayerGlobal();
    const deveMostrar = !temPlayerPrincipalNaTela;
    mini.classList.toggle("visivel", deveMostrar);
    mini.classList.toggle("minimizado", Boolean(playerGlobalSite.minimizado));

    const tituloEl = document.getElementById("miniPlayerTitulo");
    if (tituloEl) {
        tituloEl.textContent = playerGlobalSite.nomeAtual || "Tocando música";
    }

    const btnPlayMini = document.getElementById("btnMiniPlay");
    if (btnPlayMini) {
        btnPlayMini.textContent = playerGlobalSite.audio.paused ? "▶" : "❚❚";
    }

    const btnMin = document.getElementById("btnMiniMinimizar");
    if (btnMin) {
        btnMin.textContent = playerGlobalSite.minimizado ? "♪" : "−";
    }

    const miniVol = document.getElementById("miniPlayerVolume");
    if (miniVol) {
        miniVol.value = String(playerGlobalSite.audio.volume);
    }

    atualizarTempoGlobalUI();
}

function inicializarEventosAudioGlobal() {
    if (playerGlobalSite.inicializadoEventos) return;
    playerGlobalSite.inicializadoEventos = true;

    const audio = playerGlobalSite.audio;

    audio.addEventListener("loadedmetadata", function () {
        atualizarTempoGlobalUI();
    });

    audio.addEventListener("timeupdate", function () {
        atualizarTempoGlobalUI();
        salvarEstadoMusica(false);
    });

    audio.addEventListener("play", function () {
        if (playerGlobalSite.uiPrincipal) {
            playerGlobalSite.uiPrincipal.sincronizarBotaoPlay();
        }
        atualizarMiniPlayerUI();
        salvarEstadoMusica(true);
    });

    audio.addEventListener("pause", function () {
        if (playerGlobalSite.uiPrincipal) {
            playerGlobalSite.uiPrincipal.sincronizarBotaoPlay();
        }
        atualizarMiniPlayerUI();
        salvarEstadoMusica(true);
    });

    audio.addEventListener("ended", function () {
        proximaMusicaGlobal();
    });

    window.addEventListener("beforeunload", function () {
        salvarEstadoMusica(true);
    });
}

async function restaurarEstadoMusicaSeExistir() {
    if (ehPaginaPublicaAtual() || playerGlobalSite.urlCarregada) {
        atualizarMiniPlayerUI();
        return;
    }

    const salvoRaw = sessionStorage.getItem(CHAVE_ESTADO_MUSICA);
    if (!salvoRaw) return;

    try {
        const salvo = JSON.parse(salvoRaw);
        if (!salvo || !salvo.url) return;

        await carregarListaMusicasGlobal(false);
        playerGlobalSite.urlCarregada = salvo.url;
        playerGlobalSite.nomeAtual = salvo.nome || "Música";
        playerGlobalSite.minimizado = Boolean(salvo.minimizado);

        const idx = playerGlobalSite.todasMusicas.findIndex(m => resolverUrlArquivo(m.url) === salvo.url);
        if (idx >= 0) {
            playerGlobalSite.indiceAtual = idx;
        }

        const audio = playerGlobalSite.audio;
        if (typeof salvo.volume === "number" && salvo.volume >= 0 && salvo.volume <= 1) {
            audio.volume = salvo.volume;
        }
        audio.src = salvo.url;

        const tempoSalvo = Number(salvo.tempo || 0);
        audio.addEventListener("loadedmetadata", function aplicarTempo() {
            audio.removeEventListener("loadedmetadata", aplicarTempo);
            if (tempoSalvo > 0 && (!audio.duration || tempoSalvo < audio.duration)) {
                audio.currentTime = tempoSalvo;
            }
            atualizarTempoGlobalUI();
        });

        atualizarMiniPlayerUI();
        if (playerGlobalSite.uiPrincipal) {
            playerGlobalSite.uiPrincipal.renderizarMusicas();
        }

        if (salvo.tocando) {
            audio.play().catch(function () {
                const retomarAoClicar = function () {
                    document.removeEventListener("click", retomarAoClicar);
                    if (playerGlobalSite.urlCarregada && playerGlobalSite.audio.paused) {
                        playerGlobalSite.audio.play().catch(function () {});
                    }
                };
                document.addEventListener("click", retomarAoClicar, { once: true });
            });
        }
    } catch (erro) {
        console.error(erro);
    }
}

async function iniciarPlayerMusicas() {
    const listaEl = document.getElementById("listaMusicasPlayer");
    if (!listaEl) {
        playerGlobalSite.uiPrincipal = null;
        atualizarMiniPlayerUI();
        return;
    }

    const buscaInput = document.getElementById("buscaMusica");
    const progresso = document.getElementById("progressoMusica");
    const btnPlay = document.getElementById("btnPlayMusica");
    const btnAnterior = document.getElementById("btnAnteriorMusica");
    const btnProxima = document.getElementById("btnProximaMusica");

    await carregarListaMusicasGlobal(true);
    playerGlobalSite.musicasFiltradas = [...playerGlobalSite.todasMusicas];

    function atualizarTempoNaLista(textoTempo) {
        const spanTempo = listaEl.querySelector(".tempoMusicaAtiva");
        if (!spanTempo) return;
        spanTempo.textContent = textoTempo;
    }

    function sincronizarBotaoPlay() {
        if (!btnPlay) return;
        if (playerGlobalSite.audio.paused) {
            btnPlay.title = "Tocar";
            btnPlay.style.opacity = "1";
        } else {
            btnPlay.title = "Pausar";
            btnPlay.style.opacity = "0.75";
        }
    }

    function renderizarMusicas() {
        listaEl.innerHTML = "";
        if (playerGlobalSite.musicasFiltradas.length === 0) {
            listaEl.innerHTML = `<div class="musicaItem"><span>Nenhuma música na pasta musicas</span></div>`;
            return;
        }

        const audio = playerGlobalSite.audio;

        playerGlobalSite.musicasFiltradas.forEach(function (musica, index) {
            const urlCompleta = resolverUrlArquivo(musica.url);
            const ativa = playerGlobalSite.urlCarregada
                ? urlCompleta === playerGlobalSite.urlCarregada
                : index === playerGlobalSite.indiceAtual;
            const div = document.createElement("div");
            div.className = ativa ? "musicaItem tocando" : "musicaItem";

            const spanNome = document.createElement("span");
            spanNome.textContent = musica.nome;

            const spanTempo = document.createElement("span");
            if (ativa) {
                spanTempo.className = "tempoMusicaAtiva";
                spanTempo.textContent = audio.duration
                    ? `${formatarTempoAudio(audio.currentTime)} / ${formatarTempoAudio(audio.duration)}`
                    : formatarTempoAudio(audio.currentTime);
            }

            div.appendChild(spanNome);
            div.appendChild(spanTempo);

            div.addEventListener("click", function () {
                tocarMusicaGlobalPorIndice(index, true);
            });

            listaEl.appendChild(div);
        });
    }

    playerGlobalSite.uiPrincipal = {
        listaEl,
        buscaInput,
        progresso,
        btnPlay,
        btnAnterior,
        btnProxima,
        renderizarMusicas,
        atualizarTempoNaLista,
        sincronizarBotaoPlay
    };

    if (progresso) {
        if (playerGlobalSite.audio.duration) {
            progresso.value = (playerGlobalSite.audio.currentTime / playerGlobalSite.audio.duration) * 100;
        }
        progresso.addEventListener("mousedown", function () {
            playerGlobalSite.arrastandoBarra = true;
        });
        progresso.addEventListener("mouseup", function () {
            playerGlobalSite.arrastandoBarra = false;
        });
        progresso.addEventListener("input", function () {
            if (playerGlobalSite.audio.duration) {
                playerGlobalSite.audio.currentTime = (Number(progresso.value) / 100) * playerGlobalSite.audio.duration;
                atualizarTempoGlobalUI();
            }
        });
    }

    if (btnPlay) {
        btnPlay.addEventListener("click", alternarPlayPauseGlobal);
    }

    if (btnAnterior) {
        btnAnterior.addEventListener("click", anteriorMusicaGlobal);
    }

    if (btnProxima) {
        btnProxima.addEventListener("click", proximaMusicaGlobal);
    }

    if (buscaInput) {
        buscaInput.addEventListener("input", function () {
            const termo = buscaInput.value.toLowerCase();
            playerGlobalSite.musicasFiltradas = playerGlobalSite.todasMusicas.filter(m =>
                m.nome.toLowerCase().includes(termo)
            );
            playerGlobalSite.indiceAtual = 0;
            renderizarMusicas();
        });
    }

    sincronizarBotaoPlay();
    renderizarMusicas();
    atualizarMiniPlayerUI();
}

function criarCardGeneroElemento(genero) {
    const card = document.createElement("div");
    card.className = "cardGenero";
    card.setAttribute("data-genero", genero.nome);

    const img = document.createElement("img");
    img.src = resolverUrlArquivo(genero.imagem);
    img.alt = genero.nome;

    const span = document.createElement("span");
    const classeEspecifica = CLASSES_GENEROS_PADRAO[String(genero.nome).toLowerCase()] || "tituloGeneroPadrao";
    span.className = `tituloGenero ${classeEspecifica}`;
    span.textContent = genero.nome;

    card.appendChild(img);
    card.appendChild(span);
    return card;
}

async function iniciarGeneros() {
    const gradeGeneros = document.getElementById("gradeGeneros");
    if (!gradeGeneros) return;

    const secaoResultado = document.getElementById("resultadoGenero");
    const tituloGenero = document.getElementById("tituloGeneroSelecionado");
    const gradeLivros = document.getElementById("gradeLivrosGenero");

    async function abrirGenero(nomeGenero) {
        const { livros } = await buscarLivrosAPI(nomeGenero);

        tituloGenero.textContent = `Livros de ${nomeGenero}`;
        secaoResultado.style.display = "block";
        gradeLivros.innerHTML = "";

        if (livros.length === 0) {
            gradeLivros.innerHTML = `<p class="avisoStatus">Nenhum livro cadastrado neste gênero ainda.</p>`;
        } else {
            livros.forEach(function (livro) {
                const cardLivro = criarCardLivroHTML(livro, false);
                cardLivro.addEventListener("click", function () {
                    abrirModalLivro(livro, {
                        onAtualizarLista: function () {
                            abrirGenero(nomeGenero);
                        }
                    });
                });
                gradeLivros.appendChild(cardLivro);
            });
        }

        secaoResultado.scrollIntoView({ behavior: "smooth" });
    }

    function vincularCliquesCards() {
        gradeGeneros.querySelectorAll(".cardGenero").forEach(function (card) {
            card.addEventListener("click", function () {
                const nomeGenero = card.getAttribute("data-genero");
                abrirGenero(nomeGenero);
            });
        });
    }

    try {
        const resp = await fetch(`${API_URL}/generos`);
        if (resp.ok) {
            const lista = await resp.json();
            const generosVisuais = lista.filter(g => g.imagem);
            if (generosVisuais.length > 0) {
                gradeGeneros.innerHTML = "";
                generosVisuais.forEach(function (g) {
                    gradeGeneros.appendChild(criarCardGeneroElemento(g));
                });
            }
        }
    } catch (erro) {
        console.error(erro);
    }

    vincularCliquesCards();
    iniciarSolicitacaoGenero();
}

function iniciarSolicitacaoGenero() {
    const btnAbrir = document.getElementById("btnAbrirSolicitarGenero");
    const modal = document.getElementById("modalSolicitarGenero");
    const btnFechar = document.getElementById("btnFecharModalGenero");
    const form = document.getElementById("formSolicitarGenero");
    const statusEl = document.getElementById("statusSolicitarGenero");
    const listaEl = document.getElementById("listaMinhasSolicitacoesGeneros");
    if (!btnAbrir || !modal || !form) return;

    async function carregarMinhasSugestoes() {
        if (!listaEl) return;
        listaEl.innerHTML = `<p class="avisoStatus">Carregando...</p>`;
        try {
            const resp = await fetch(`${API_URL}/generos/minhas-solicitacoes`, {
                headers: obterHeadersAuth(false)
            });
            if (!resp.ok) throw new Error();
            const lista = await resp.json();
            listaEl.innerHTML = "";
            if (lista.length === 0) {
                listaEl.innerHTML = `<p class="avisoStatus">Você ainda não sugeriu nenhum gênero.</p>`;
                return;
            }
            lista.forEach(function (item) {
                const div = document.createElement("div");
                div.className = "itemStatusSolicitacao";
                div.innerHTML = `
                    <span><strong>${escaparHtml(item.nome_genero)}</strong></span>
                    <span class="statusPill ${escaparHtml(item.status)}">${escaparHtml(item.status)}</span>
                `;
                listaEl.appendChild(div);
            });
        } catch (erro) {
            listaEl.innerHTML = `<p class="avisoStatus">Não foi possível carregar suas sugestões.</p>`;
        }
    }

    btnAbrir.addEventListener("click", function () {
        if (statusEl) statusEl.textContent = "";
        modal.classList.add("aberto");
        carregarMinhasSugestoes();
    });

    if (btnFechar) {
        btnFechar.addEventListener("click", function () {
            modal.classList.remove("aberto");
        });
    }

    modal.addEventListener("click", function (e) {
        if (e.target === modal) modal.classList.remove("aberto");
    });

    form.addEventListener("submit", async function (e) {
        e.preventDefault();
        const nome_genero = document.getElementById("nomeGeneroSolicitado").value.trim();
        if (!nome_genero) return;

        try {
            const resp = await fetch(`${API_URL}/generos/solicitar`, {
                method: "POST",
                headers: obterHeadersAuth(true),
                body: JSON.stringify({ nome_genero })
            });
            const dados = await resp.json();
            if (!resp.ok) {
                if (statusEl) {
                    statusEl.style.color = "#b30000";
                    statusEl.textContent = dados.mensagem || "Erro ao enviar sugestão.";
                }
            } else {
                if (statusEl) {
                    statusEl.style.color = "#1b6b28";
                    statusEl.textContent = dados.mensagem || "Sugestão enviada!";
                }
                form.reset();
                carregarMinhasSugestoes();
            }
        } catch (erro) {
            if (statusEl) {
                statusEl.style.color = "#b30000";
                statusEl.textContent = "Erro de conexão com o servidor.";
            }
        }
    });
}

async function iniciarRecentes() {
    const grade = document.getElementById("gradeRecentes");
    if (!grade) return;

    async function carregar() {
        const { livros } = await buscarLivrosAPI();
        grade.innerHTML = "";

        livros.forEach(function (livro) {
            const card = criarCardLivroHTML(livro, false);
            card.addEventListener("click", function () {
                abrirModalLivro(livro, { onAtualizarLista: carregar });
            });
            grade.appendChild(card);
        });
    }

    carregar();
}

async function iniciarCatalogo() {
    const grade = document.getElementById("gradeCatalogo");
    const inputPesquisa = document.getElementById("pesquisaCatalogo");
    if (!grade) return;

    let livros = [];

    function renderizar(lista) {
        grade.innerHTML = "";
        if (lista.length === 0) {
            if (inputPesquisa && inputPesquisa.value.trim()) {
                grade.innerHTML = `<p class="avisoStatus">Nenhum livro encontrado para a pesquisa.</p>`;
            }
            return;
        }

        lista.forEach(function (livro) {
            const card = criarCardLivroHTML(livro, false);
            card.addEventListener("click", function () {
                abrirModalLivro(livro, { onAtualizarLista: carregarCatalogo });
            });
            grade.appendChild(card);
        });
    }

    async function carregarCatalogo() {
        const res = await buscarLivrosAPI();
        livros = res.livros;
        aplicarFiltro();
    }

    function aplicarFiltro() {
        const termo = inputPesquisa ? inputPesquisa.value.toLowerCase().trim() : "";
        if (!termo) {
            renderizar(livros);
            return;
        }
        const filtrados = livros.filter(function (l) {
            const titulo = (l.titulo || l["título"] || "").toLowerCase();
            const autores = (l.autores || "").toLowerCase();
            const generos = (l.generos || "").toLowerCase();
            return titulo.includes(termo) || autores.includes(termo) || generos.includes(termo);
        });
        renderizar(filtrados);
    }

    if (inputPesquisa) {
        inputPesquisa.addEventListener("input", aplicarFiltro);
    }

    carregarCatalogo();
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
        const resposta = await fetch(rota, {
            headers: obterHeadersAuth(false)
        });
        if (!resposta.ok) throw new Error("API indisponível");
        emprestimos = await resposta.json();
    } catch (erro) {
        emprestimos = [];
    }

    grade.innerHTML = "";

    if (emprestimos.length === 0) {
        grade.innerHTML = `<p class="avisoStatus">Você ainda não começou a ler nenhum livro. Escolha ou compre um no Catálogo!</p>`;
        return;
    }

    emprestimos.forEach(function (emp) {
        const livroObjeto = {
            id: emp.livros_id,
            titulo: emp.nome_Livros,
            subtitulo: emp.subtitulo,
            autores: emp.nome_Autores,
            generos: emp.generos,
            capa: emp.capa,
            sinopse: emp.sinopse,
            numero_paginas: emp.numero_paginas,
            faixa_etaria: emp.faixa_etaria,
            preco: emp.preco,
            idioma: emp.idioma,
            possui_acesso: true
        };

        const card = criarCardLivroHTML(livroObjeto, false);
        card.addEventListener("click", function () {
            abrirModalLivro(livroObjeto, {
                idEmprestimo: emp.id_Emprestimos,
                onDevolver: async function (idEmp) {
                    try {
                        await fetch(`${API_URL}/emprestimos/${idEmp}`, {
                            method: "DELETE",
                            headers: obterHeadersAuth(false)
                        });
                    } catch (e) {
                        console.error(e);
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
                const resposta = await fetch(`${API_URL}/livros/usuario/${usuario.id}`, {
                    headers: obterHeadersAuth(false)
                });
                if (!resposta.ok) {
                    throw new Error("Erro ao buscar livros do usuário");
                }
                livros = await resposta.json();
            } catch (erro) {
                livros = [];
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
                        const resp = await fetch(`${API_URL}/livros/${livro.id}`, {
                            method: "DELETE",
                            headers: obterHeadersAuth(true),
                            body: JSON.stringify({})
                        });
                        if (!resp.ok) {
                            const err = await resp.json();
                            alert(err.mensagem || "Erro ao deletar livro.");
                            return;
                        }
                    } catch (erro) {
                        alert("Erro ao conectar ao servidor para deletar livro.");
                        return;
                    }

                    carregar();
                } else {
                    abrirModalLivro(livro, { onAtualizarLista: carregar });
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

function padronizarImagemGenero(arquivo) {
    return new Promise(function (resolve, reject) {
        lerArquivoComoDataUrl(arquivo)
            .then(function (dataUrl) {
                const img = new Image();
                img.onload = function () {
                    const larguraAlvo = 1552;
                    const alturaAlvo = 688;
                    const proporcaoAlvo = larguraAlvo / alturaAlvo;
                    const proporcaoImg = img.width / img.height;

                    let sx = 0;
                    let sy = 0;
                    let sw = img.width;
                    let sh = img.height;

                    if (proporcaoImg > proporcaoAlvo) {
                        sw = img.height * proporcaoAlvo;
                        sx = (img.width - sw) / 2;
                    } else {
                        sh = img.width / proporcaoAlvo;
                        sy = (img.height - sh) / 2;
                    }

                    const canvas = document.createElement("canvas");
                    canvas.width = larguraAlvo;
                    canvas.height = alturaAlvo;
                    const ctx = canvas.getContext("2d");
                    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, larguraAlvo, alturaAlvo);

                    resolve(canvas.toDataURL("image/jpeg", 0.9));
                };
                img.onerror = reject;
                img.src = dataUrl;
            })
            .catch(reject);
    });
}

function normalizarGenerosInput(texto) {
    if (!texto) return [];
    const partes = String(texto).split(/[,;/]/);
    const vistos = new Set();
    const lista = [];
    for (const p of partes) {
        const limpo = p.trim();
        if (!limpo) continue;
        const chave = limpo.toLowerCase();
        if (vistos.has(chave)) continue;
        vistos.add(chave);
        lista.push(limpo);
    }
    return lista;
}

async function buscarGenerosDisponiveisParaChips() {
    try {
        const resp = await fetch(`${API_URL}/generos`);
        if (!resp.ok) throw new Error();
        const todos = await resp.json();
        const visuais = todos.filter(g => g.imagem);
        return visuais.length > 0 ? visuais.map(g => g.nome) : todos.map(g => g.nome);
    } catch (erro) {
        return ["Sci-Fi", "Fantasia", "Ação", "Comédia", "Terror", "Aventura", "Mangá"];
    }
}

function montarSeletorGenerosChips(containerEl, inputEl, generosLista) {
    if (!containerEl || !inputEl) return;

    function sincronizarVisualChips() {
        const atuais = normalizarGenerosInput(inputEl.value).map(g => g.toLowerCase());
        containerEl.querySelectorAll(".chipGenero").forEach(function (btn) {
            const nome = btn.getAttribute("data-genero").toLowerCase();
            btn.classList.toggle("selecionado", atuais.includes(nome));
        });
    }

    containerEl.innerHTML = "";
    generosLista.forEach(function (nomeGenero) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "chipGenero";
        btn.setAttribute("data-genero", nomeGenero);
        btn.textContent = nomeGenero;

        btn.addEventListener("click", function () {
            const atuais = normalizarGenerosInput(inputEl.value);
            const idx = atuais.findIndex(item => item.toLowerCase() === nomeGenero.toLowerCase());
            if (idx >= 0) {
                atuais.splice(idx, 1);
            } else {
                atuais.push(nomeGenero);
            }
            inputEl.value = atuais.join(", ");
            sincronizarVisualChips();
        });

        containerEl.appendChild(btn);
    });

    if (!inputEl.dataset.chipsSincronizado) {
        inputEl.dataset.chipsSincronizado = "1";
        inputEl.addEventListener("input", sincronizarVisualChips);
    }

    sincronizarVisualChips();
}

async function iniciarCriarNovoLivro() {
    const form = document.getElementById("formCriarLivro");
    if (!form) return;

    const inputTagsLivro = document.getElementById("tagsLivro");
    const containerChipsCriar = document.getElementById("seletorGenerosCriarLivro");
    if (containerChipsCriar && inputTagsLivro) {
        const listaGeneros = await buscarGenerosDisponiveisParaChips();
        montarSeletorGenerosChips(containerChipsCriar, inputTagsLivro, listaGeneros);
    }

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
            generos: normalizarGenerosInput(document.getElementById("tagsLivro").value),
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
            capa: capaBase64
        };

        try {
            const resposta = await fetch(`${API_URL}/livros`, {
                method: "POST",
                headers: obterHeadersAuth(true),
                body: JSON.stringify(dadosLivro)
            });

            if (!resposta.ok) {
                const err = await resposta.json();
                alert(err.mensagem || "Erro ao salvar livro no banco.");
                return;
            }

            alert("Livro criado com sucesso!");
            navegarParaPagina("meusLivros_CriarLivro.html");
        } catch (erro) {
            alert("Erro de conexão com o servidor ao salvar livro.");
        } finally {
            if (btnSubmit) {
                btnSubmit.disabled = false;
                btnSubmit.textContent = "Criar Livro";
            }
        }
    });
}

async function iniciarAjuda() {
    const form = document.getElementById("formAjuda");
    const lista = document.getElementById("listaMensagensAjuda");
    const btnAtualizar = document.getElementById("btnAtualizarSuporte");
    if (!form || !lista) return;

    async function carregarHistorico() {
        lista.innerHTML = `<p class="avisoStatus">Carregando mensagens...</p>`;
        try {
            const resp = await fetch(`${API_URL}/suporte/minhas`, {
                headers: obterHeadersAuth(false)
            });
            if (!resp.ok) throw new Error("Erro ao carregar suporte");
            const mensagens = await resp.json();

            lista.innerHTML = "";
            if (mensagens.length === 0) {
                lista.innerHTML = `<p class="avisoStatus">Você ainda não enviou nenhuma mensagem para o suporte. Envie sua dúvida acima e um administrador responderá aqui.</p>`;
                return;
            }

            mensagens.forEach(function (msg) {
                const bolha = document.createElement("div");
                const ehAdmin = msg.remetente_tipo === "admin";
                bolha.className = ehAdmin ? "bolhaChat admin" : "bolhaChat usuario";
                bolha.innerHTML = `
                    <div class="bolhaChatTopo">
                        <strong>${ehAdmin ? "Administrador (Suporte)" : "Você"}</strong>
                        <span>${escaparHtml(formatarDataHora(msg.criado_em))}</span>
                    </div>
                    <p>${escaparHtml(msg.mensagem)}</p>
                `;
                lista.appendChild(bolha);
            });
        } catch (erro) {
            lista.innerHTML = `<p class="avisoStatus">Não foi possível carregar as mensagens de suporte.</p>`;
        }
    }

    form.addEventListener("submit", async function (evento) {
        evento.preventDefault();

        const input = document.getElementById("mensagemAjuda");
        const mensagem = input.value.trim();
        if (!mensagem) return;

        const btnEnviar = form.querySelector('button[type="submit"]');
        if (btnEnviar) btnEnviar.disabled = true;

        try {
            const resp = await fetch(`${API_URL}/suporte/enviar`, {
                method: "POST",
                headers: obterHeadersAuth(true),
                body: JSON.stringify({ mensagem })
            });
            const dados = await resp.json();
            if (!resp.ok) {
                alert(dados.mensagem || "Erro ao enviar mensagem.");
                return;
            }
            form.reset();
            carregarHistorico();
        } catch (erro) {
            alert("Erro de conexão ao enviar mensagem para o suporte.");
        } finally {
            if (btnEnviar) btnEnviar.disabled = false;
        }
    });

    if (btnAtualizar) {
        btnAtualizar.addEventListener("click", carregarHistorico);
    }

    carregarHistorico();
}

async function iniciarPerfil() {
    const pagina = document.getElementById("paginaPerfil");
    if (!pagina) return;

    const fotoGrande = document.getElementById("perfilFotoGrande");
    const iconeHeader = document.querySelector(".iconeUsuario");
    if (fotoGrande && iconeHeader) {
        fotoGrande.title = "Clique para alterar sua foto de perfil";
        fotoGrande.addEventListener("click", function () {
            iconeHeader.click();
        });
        fotoGrande.addEventListener("error", function () {
            fotoGrande.src = "../assets/usuário.png";
        });
    }

    async function carregarDadosPerfil() {
        try {
            const resp = await fetch(`${API_URL}/usuarios/me`, {
                headers: obterHeadersAuth(false)
            });
            if (!resp.ok) throw new Error();
            const u = await resp.json();

            salvarUsuarioLogado(u);
            atualizarElementosHeaderComUsuario(u, u.notificacoes_nao_lidas || 0);

            document.getElementById("perfilNome").textContent = u.nome_completo || "-";
            document.getElementById("perfilEmail").textContent = u.email || "-";
            document.getElementById("perfilCpf").textContent = u.cpf || "-";
            document.getElementById("perfilTelefone").textContent = u.telefone || "-";
            document.getElementById("perfilNascimento").textContent = formatarDataSimples(u.data_nascimento);

            const ehAdmin = u.tipo === "admin";
            document.getElementById("perfilTipoTexto").textContent = ehAdmin ? "Administrador" : "Usuário";
            const badge = document.getElementById("perfilTipoBadge");
            if (badge) {
                badge.textContent = ehAdmin ? "Administrador" : "Usuário";
                badge.classList.toggle("admin", ehAdmin);
            }

            document.getElementById("perfilSaldoValor").textContent = formatarMoeda(u.saldo || 0);

            if (fotoGrande && u.foto_perfil) {
                fotoGrande.src = resolverUrlArquivo(u.foto_perfil);
            }
        } catch (erro) {
            console.error(erro);
        }
    }

    async function carregarNotificacoes() {
        const container = document.getElementById("listaNotificacoesPerfil");
        if (!container) return;
        container.innerHTML = `<p class="avisoStatus">Carregando notificações...</p>`;

        try {
            const resp = await fetch(`${API_URL}/notificacoes`, {
                headers: obterHeadersAuth(false)
            });
            if (!resp.ok) throw new Error();
            const lista = await resp.json();

            container.innerHTML = "";
            if (lista.length === 0) {
                container.innerHTML = `<p class="avisoStatus">Você não possui notificações no momento.</p>`;
                return;
            }

            lista.forEach(function (notif) {
                const item = document.createElement("div");
                item.className = notif.lida ? "itemNotificacao" : "itemNotificacao naoLida";
                item.innerHTML = `
                    <div>
                        <h4>${escaparHtml(notif.titulo)}</h4>
                        <p>${escaparHtml(notif.mensagem)}</p>
                        <small>${escaparHtml(formatarDataHora(notif.criado_em))}</small>
                    </div>
                    ${notif.lida ? "" : `<button class="btnSecundarioAcao btnMenor" type="button">Marcar lida</button>`}
                `;

                const btnLida = item.querySelector("button");
                if (btnLida) {
                    btnLida.addEventListener("click", async function () {
                        await fetch(`${API_URL}/notificacoes/${notif.id}/lida`, {
                            method: "PATCH",
                            headers: obterHeadersAuth(false)
                        });
                        carregarNotificacoes();
                        carregarDadosPerfil();
                    });
                }

                container.appendChild(item);
            });
        } catch (erro) {
            container.innerHTML = `<p class="avisoStatus">Erro ao carregar notificações.</p>`;
        }
    }

    async function carregarLivrosComprados() {
        const grade = document.getElementById("gradeLivrosCompradosPerfil");
        if (!grade) return;

        try {
            const resp = await fetch(`${API_URL}/carteira/compras`, {
                headers: obterHeadersAuth(false)
            });
            if (!resp.ok) throw new Error();
            const livros = await resp.json();

            grade.innerHTML = "";
            if (livros.length === 0) {
                grade.innerHTML = `<p class="avisoStatus">Você ainda não comprou nenhum livro.</p>`;
                return;
            }

            livros.forEach(function (livro) {
                const card = criarCardLivroHTML(livro, false);
                card.addEventListener("click", function () {
                    abrirModalLivro(livro);
                });
                grade.appendChild(card);
            });
        } catch (erro) {
            grade.innerHTML = `<p class="avisoStatus">Erro ao carregar livros comprados.</p>`;
        }
    }

    async function adicionarValorCarteira(valor) {
        const statusEl = document.getElementById("statusCarteira");
        if (statusEl) statusEl.textContent = "";

        try {
            const resp = await fetch(`${API_URL}/carteira/adicionar`, {
                method: "POST",
                headers: obterHeadersAuth(true),
                body: JSON.stringify({ valor })
            });
            const dados = await resp.json();
            if (!resp.ok) {
                if (statusEl) {
                    statusEl.style.color = "#b30000";
                    statusEl.textContent = dados.mensagem || "Erro ao adicionar saldo.";
                }
                return;
            }
            if (statusEl) {
                statusEl.style.color = "#1b6b28";
                statusEl.textContent = dados.mensagem || "Saldo atualizado!";
            }
            document.getElementById("perfilSaldoValor").textContent = formatarMoeda(dados.saldo);
            await carregarDadosPerfil();
        } catch (erro) {
            if (statusEl) {
                statusEl.style.color = "#b30000";
                statusEl.textContent = "Erro de conexão com o servidor.";
            }
        }
    }

    document.querySelectorAll(".btnValorRapido").forEach(function (btn) {
        btn.addEventListener("click", function () {
            const valor = Number(btn.getAttribute("data-valor"));
            adicionarValorCarteira(valor);
        });
    });

    const formSaldo = document.getElementById("formAdicionarSaldo");
    if (formSaldo) {
        formSaldo.addEventListener("submit", async function (e) {
            e.preventDefault();
            const input = document.getElementById("inputValorSaldo");
            const valor = Number(input.value);
            if (!valor || valor <= 0) return;
            await adicionarValorCarteira(valor);
            formSaldo.reset();
        });
    }

    const btnTodasLidas = document.getElementById("btnMarcarTodasLidas");
    if (btnTodasLidas) {
        btnTodasLidas.addEventListener("click", async function () {
            await fetch(`${API_URL}/notificacoes/ler-todas`, {
                method: "PATCH",
                headers: obterHeadersAuth(false)
            });
            carregarNotificacoes();
            carregarDadosPerfil();
        });
    }

    await carregarDadosPerfil();
    carregarNotificacoes();
    carregarLivrosComprados();
}

async function iniciarPainelAdmin() {
    const painel = document.getElementById("painelAdmin");
    if (!painel) return;

    if (!ehUsuarioAdmin()) {
        window.location.replace("menuPrincipal.html");
        return;
    }

    const abasBtns = document.querySelectorAll(".abaAdminBtn");
    const secoes = document.querySelectorAll(".secaoAdmin");

    function abrirAba(idAba) {
        abasBtns.forEach(btn => btn.classList.toggle("ativo", btn.getAttribute("data-aba") === idAba));
        secoes.forEach(sec => sec.classList.toggle("ativa", sec.id === idAba));

        if (idAba === "abaAdminLivros") carregarLivrosAdmin();
        if (idAba === "abaAdminUsuarios") carregarUsuariosAdmin();
        if (idAba === "abaAdminMusicas") {
            carregarSolicitacoesMusicasAdmin();
            carregarMusicasAtivasAdmin();
        }
        if (idAba === "abaAdminGeneros") {
            carregarSolicitacoesGenerosAdmin();
            carregarGenerosAtivosAdmin();
        }
        if (idAba === "abaAdminSuporte") carregarConversasSuporteAdmin();
    }

    abasBtns.forEach(function (btn) {
        btn.addEventListener("click", function () {
            abrirAba(btn.getAttribute("data-aba"));
        });
    });

    let todosLivrosAdmin = [];
    let livroIdParaDeletar = null;
    const modalDeletarLivro = document.getElementById("modalDeletarLivroAdmin");
    const formDeletarLivro = document.getElementById("formDeletarLivroAdmin");

    function abrirModalDeletarLivroAdmin(livro) {
        livroIdParaDeletar = livro.id;
        const titulo = livro.titulo || livro["título"] || "Livro";
        document.getElementById("textoLivroDeletarAdmin").textContent =
            `Você está prestes a deletar o livro "${titulo}" (Criador: ${livro.criador_nome || "Não identificado"}).`;
        document.getElementById("motivoDeletarLivroAdmin").value = "";
        modalDeletarLivro.classList.add("aberto");
    }

    function fecharModalDeletarLivro() {
        modalDeletarLivro.classList.remove("aberto");
        livroIdParaDeletar = null;
    }

    document.getElementById("btnFecharModalDeletarLivro").addEventListener("click", fecharModalDeletarLivro);
    document.getElementById("btnCancelarDeletarLivro").addEventListener("click", fecharModalDeletarLivro);
    modalDeletarLivro.addEventListener("click", function (e) {
        if (e.target === modalDeletarLivro) fecharModalDeletarLivro();
    });

    formDeletarLivro.addEventListener("submit", async function (e) {
        e.preventDefault();
        if (!livroIdParaDeletar) return;
        const motivo = document.getElementById("motivoDeletarLivroAdmin").value.trim();
        if (!motivo) {
            alert("Informe o motivo da exclusão.");
            return;
        }

        try {
            const resp = await fetch(`${API_URL}/admin/livros/${livroIdParaDeletar}`, {
                method: "DELETE",
                headers: obterHeadersAuth(true),
                body: JSON.stringify({ motivo })
            });
            const dados = await resp.json();
            if (!resp.ok) {
                alert(dados.mensagem || "Erro ao deletar livro.");
                return;
            }
            alert(dados.mensagem || "Livro deletado!");
            fecharModalDeletarLivro();
            carregarLivrosAdmin();
            if (usuarioDetalhesAtualId) {
                abrirDetalhesUsuarioAdmin(usuarioDetalhesAtualId);
            }
        } catch (erro) {
            alert("Erro ao conectar ao servidor.");
        }
    });

    function renderizarLivrosAdmin(lista) {
        const container = document.getElementById("listaAdminLivros");
        container.innerHTML = "";
        if (lista.length === 0) {
            container.innerHTML = `<p class="avisoStatus">Nenhum livro cadastrado no sistema.</p>`;
            return;
        }

        const opcoesFaixa = ["Livre", "10+", "12+", "14+", "16+", "18+"];

        lista.forEach(function (livro) {
            const titulo = livro.titulo || livro["título"] || "Livro";
            const faixaAtual = livro.faixa_etaria || "Livre";
            const capaUrl = livro.capa ? resolverUrlArquivo(livro.capa) : "";

            const item = document.createElement("div");
            item.className = "cardAdminItem";

            const opcoesHtml = opcoesFaixa.map(f =>
                `<option value="${f}" ${f.toLowerCase() === String(faixaAtual).toLowerCase() ? "selected" : ""}>${f}</option>`
            ).join("");

            item.innerHTML = `
                <div class="cardAdminInfo">
                    ${capaUrl ? `<img class="miniCapaAdmin" src="${escaparHtml(capaUrl)}" alt="${escaparHtml(titulo)}">` : ""}
                    <div>
                        <h4>${escaparHtml(titulo)}</h4>
                        <p><strong>Autor(es):</strong> ${escaparHtml(livro.autores || "Não informado")} | <strong>Criador:</strong> ${escaparHtml(livro.criador_nome || "Sistema")}</p>
                        <p><strong>Gênero(s):</strong> ${escaparHtml(livro.generos || "Nenhum")}</p>
                        <p><strong>Preço:</strong> ${formatarMoeda(livro.preco || 0)} | <strong>Classificação atual:</strong> ${escaparHtml(faixaAtual)}</p>
                    </div>
                </div>
                <div class="cardAdminAcoes">
                    <button class="btnSecundarioAcao btnMenor btnAdminLer" type="button">Ler Livro</button>
                    <button class="btnSecundarioAcao btnMenor btnAdminEditarGeneros" type="button">Gêneros</button>
                    <select class="selectClassificacaoAdmin">${opcoesHtml}</select>
                    <button class="btnSalvarLivro btnMenor btnAdminSalvarFaixa" type="button">Salvar Classificação</button>
                    <button class="btnPerigo btnMenor btnAdminDeletar" type="button">Deletar Livro</button>
                </div>
            `;

            item.querySelector(".btnAdminLer").addEventListener("click", function () {
                abrirLeitorLivro(livro);
            });

            item.querySelector(".btnAdminEditarGeneros").addEventListener("click", function () {
                abrirModalEditarGenerosAdmin(livro);
            });

            item.querySelector(".btnAdminSalvarFaixa").addEventListener("click", async function () {
                const novaFaixa = item.querySelector(".selectClassificacaoAdmin").value;
                try {
                    const resp = await fetch(`${API_URL}/admin/livros/${livro.id}/classificacao`, {
                        method: "PATCH",
                        headers: obterHeadersAuth(true),
                        body: JSON.stringify({ faixa_etaria: novaFaixa })
                    });
                    const dados = await resp.json();
                    if (!resp.ok) {
                        alert(dados.mensagem || "Erro ao atualizar classificação.");
                        return;
                    }
                    alert("Classificação indicativa atualizada!");
                    carregarLivrosAdmin();
                } catch (erro) {
                    alert("Erro de conexão ao atualizar classificação.");
                }
            });

            item.querySelector(".btnAdminDeletar").addEventListener("click", function () {
                abrirModalDeletarLivroAdmin(livro);
            });

            container.appendChild(item);
        });
    }

    async function carregarLivrosAdmin() {
        const container = document.getElementById("listaAdminLivros");
        container.innerHTML = `<p class="avisoStatus">Carregando livros...</p>`;
        const { livros } = await buscarLivrosAPI();
        todosLivrosAdmin = livros;
        filtrarLivrosAdmin();
    }

    function filtrarLivrosAdmin() {
        const termo = (document.getElementById("filtroAdminLivros").value || "").toLowerCase().trim();
        if (!termo) {
            renderizarLivrosAdmin(todosLivrosAdmin);
            return;
        }
        const filtrados = todosLivrosAdmin.filter(l => {
            const titulo = (l.titulo || l["título"] || "").toLowerCase();
            const autores = (l.autores || "").toLowerCase();
            const criador = (l.criador_nome || "").toLowerCase();
            return titulo.includes(termo) || autores.includes(termo) || criador.includes(termo);
        });
        renderizarLivrosAdmin(filtrados);
    }

    document.getElementById("filtroAdminLivros").addEventListener("input", filtrarLivrosAdmin);

    let livroIdParaGeneros = null;
    const modalEditarGeneros = document.getElementById("modalEditarGenerosAdmin");
    const inputGenerosLivroAdmin = document.getElementById("inputGenerosLivroAdmin");
    const chipsGenerosLivroAdmin = document.getElementById("chipsGenerosLivroAdmin");

    async function abrirModalEditarGenerosAdmin(livro) {
        if (!modalEditarGeneros) return;
        livroIdParaGeneros = livro.id;
        const titulo = livro.titulo || livro["título"] || "Livro";
        document.getElementById("textoLivroGenerosAdmin").textContent = `Livro: "${titulo}"`;
        inputGenerosLivroAdmin.value = livro.generos || "";
        const listaGeneros = await buscarGenerosDisponiveisParaChips();
        montarSeletorGenerosChips(chipsGenerosLivroAdmin, inputGenerosLivroAdmin, listaGeneros);
        modalEditarGeneros.classList.add("aberto");
    }

    function fecharModalEditarGeneros() {
        if (!modalEditarGeneros) return;
        modalEditarGeneros.classList.remove("aberto");
        livroIdParaGeneros = null;
    }

    if (modalEditarGeneros) {
        document.getElementById("btnFecharModalGenerosLivro").addEventListener("click", fecharModalEditarGeneros);
        document.getElementById("btnCancelarGenerosLivro").addEventListener("click", fecharModalEditarGeneros);
        modalEditarGeneros.addEventListener("click", function (e) {
            if (e.target === modalEditarGeneros) fecharModalEditarGeneros();
        });
        document.getElementById("formEditarGenerosAdmin").addEventListener("submit", async function (e) {
            e.preventDefault();
            if (!livroIdParaGeneros) return;
            const generosSelecionados = normalizarGenerosInput(inputGenerosLivroAdmin.value);
            try {
                const resp = await fetch(`${API_URL}/livros/${livroIdParaGeneros}/generos`, {
                    method: "PATCH",
                    headers: obterHeadersAuth(true),
                    body: JSON.stringify({ generos: generosSelecionados })
                });
                const dados = await resp.json();
                if (!resp.ok) {
                    alert(dados.mensagem || "Erro ao atualizar gêneros.");
                    return;
                }
                alert(dados.mensagem || "Gêneros atualizados!");
                fecharModalEditarGeneros();
                carregarLivrosAdmin();
            } catch (erro) {
                alert("Erro de conexão ao atualizar gêneros.");
            }
        });
    }

    let todosUsuariosAdmin = [];
    let usuarioDetalhesAtualId = null;
    let usuarioParaDeletar = null;
    const modalDetalhesUsuario = document.getElementById("modalDetalhesUsuarioAdmin");
    const modalConfirmarUsuario = document.getElementById("modalConfirmarDeletarUsuario");

    document.getElementById("btnFecharModalUsuarioAdmin").addEventListener("click", function () {
        modalDetalhesUsuario.classList.remove("aberto");
        usuarioDetalhesAtualId = null;
    });
    modalDetalhesUsuario.addEventListener("click", function (e) {
        if (e.target === modalDetalhesUsuario) {
            modalDetalhesUsuario.classList.remove("aberto");
            usuarioDetalhesAtualId = null;
        }
    });

    function fecharModalConfirmarUsuario() {
        modalConfirmarUsuario.classList.remove("aberto");
        usuarioParaDeletar = null;
    }

    document.getElementById("btnFecharModalConfirmarUsuario").addEventListener("click", fecharModalConfirmarUsuario);
    document.getElementById("btnCancelarDeletarUsuario").addEventListener("click", fecharModalConfirmarUsuario);
    modalConfirmarUsuario.addEventListener("click", function (e) {
        if (e.target === modalConfirmarUsuario) fecharModalConfirmarUsuario();
    });

    document.getElementById("btnConfirmarDeletarUsuarioFinal").addEventListener("click", async function () {
        if (!usuarioParaDeletar) return;
        try {
            const resp = await fetch(`${API_URL}/admin/users/${usuarioParaDeletar.id}`, {
                method: "DELETE",
                headers: obterHeadersAuth(false)
            });
            const dados = await resp.json();
            if (!resp.ok) {
                alert(dados.mensagem || "Erro ao deletar conta.");
                return;
            }
            alert(dados.mensagem || "Conta deletada com sucesso!");
            fecharModalConfirmarUsuario();
            modalDetalhesUsuario.classList.remove("aberto");
            usuarioDetalhesAtualId = null;
            carregarUsuariosAdmin();
        } catch (erro) {
            alert("Erro de conexão ao deletar conta.");
        }
    });

    async function abrirDetalhesUsuarioAdmin(usuarioId) {
        usuarioDetalhesAtualId = usuarioId;
        const corpo = document.getElementById("corpoDetalhesUsuarioAdmin");
        corpo.innerHTML = `<p class="avisoStatus">Carregando dados do usuário...</p>`;
        modalDetalhesUsuario.classList.add("aberto");

        try {
            const resp = await fetch(`${API_URL}/admin/users/${usuarioId}`, {
                headers: obterHeadersAuth(false)
            });
            const dados = await resp.json();
            if (!resp.ok) {
                corpo.innerHTML = `<p class="avisoStatus">${escaparHtml(dados.mensagem || "Erro ao carregar usuário.")}</p>`;
                return;
            }

            const u = dados.usuario;
            const livros = dados.livros || [];
            const logado = obterUsuarioLogado();
            const ehProprioAdmin = logado && Number(logado.id) === Number(u.id);

            corpo.innerHTML = `
                <h2>Detalhes do Usuário</h2>
                <div class="perfilInfoCorpo" style="margin: 14px 0;">
                    <img class="perfilFotoGrande" src="${escaparHtml(u.foto_perfil ? resolverUrlArquivo(u.foto_perfil) : "../assets/usuário.png")}" alt="${escaparHtml(u.nome_completo)}">
                    <div class="perfilDadosLista">
                        <p><strong>Nome:</strong> ${escaparHtml(u.nome_completo)}</p>
                        <p><strong>E-mail:</strong> ${escaparHtml(u.email)}</p>
                        <p><strong>CPF:</strong> ${escaparHtml(u.cpf || "-")}</p>
                        <p><strong>Telefone:</strong> ${escaparHtml(u.telefone || "-")}</p>
                        <p><strong>Nascimento:</strong> ${escaparHtml(formatarDataSimples(u.data_nascimento))}</p>
                        <p><strong>Tipo:</strong> ${u.tipo === "admin" ? "Administrador" : "Usuário"} | <strong>Saldo:</strong> ${formatarMoeda(u.saldo || 0)}</p>
                    </div>
                </div>
                <div class="acoesModalLinha" style="justify-content: flex-start; margin-bottom: 18px;">
                    ${ehProprioAdmin
                        ? `<span class="avisoStatus" style="margin: 0;">Esta é a sua própria conta de administrador.</span>`
                        : `<button id="btnAbrirDeletarContaUsuario" class="btnPerigo btnMenor" type="button">Deletar Conta</button>`
                    }
                </div>
                <h3>Livros criados por este usuário (${livros.length})</h3>
                <div id="listaLivrosDoUsuarioModal" class="listaAdminVertical" style="margin-top: 10px;"></div>
            `;

            const btnDelConta = document.getElementById("btnAbrirDeletarContaUsuario");
            if (btnDelConta) {
                btnDelConta.addEventListener("click", function () {
                    usuarioParaDeletar = u;
                    document.getElementById("textoConfirmarDeletarUsuario").textContent =
                        `Tem certeza que deseja excluir permanentemente a conta de "${u.nome_completo}" (${u.email})? Esta ação não pode ser desfeita.`;
                    modalConfirmarUsuario.classList.add("aberto");
                });
            }

            const listaLivrosEl = document.getElementById("listaLivrosDoUsuarioModal");
            if (livros.length === 0) {
                listaLivrosEl.innerHTML = `<p class="avisoStatus">Este usuário ainda não criou nenhum livro.</p>`;
            } else {
                livros.forEach(function (livro) {
                    const titulo = livro.titulo || livro["título"] || "Livro";
                    const div = document.createElement("div");
                    div.className = "itemSolicitacaoAdmin";
                    div.innerHTML = `
                        <div class="itemSolicitacaoAdminTopo">
                            <div>
                                <strong>${escaparHtml(titulo)}</strong>
                                <p style="font-size: 13px;">Preço: ${formatarMoeda(livro.preco || 0)} | Classificação: ${escaparHtml(livro.faixa_etaria || "Livre")}</p>
                            </div>
                            <div class="cardAdminAcoes">
                                <button class="btnSecundarioAcao btnMenor btnLerLivroUsr" type="button">Ler</button>
                                <button class="btnPerigo btnMenor btnDelLivroUsr" type="button">Deletar</button>
                            </div>
                        </div>
                    `;
                    div.querySelector(".btnLerLivroUsr").addEventListener("click", function () {
                        abrirLeitorLivro(livro);
                    });
                    div.querySelector(".btnDelLivroUsr").addEventListener("click", function () {
                        abrirModalDeletarLivroAdmin({ ...livro, criador_nome: u.nome_completo });
                    });
                    listaLivrosEl.appendChild(div);
                });
            }
        } catch (erro) {
            corpo.innerHTML = `<p class="avisoStatus">Erro ao carregar detalhes do usuário.</p>`;
        }
    }

    function renderizarUsuariosAdmin(lista) {
        const container = document.getElementById("listaAdminUsuarios");
        container.innerHTML = "";
        if (lista.length === 0) {
            container.innerHTML = `<p class="avisoStatus">Nenhum usuário encontrado.</p>`;
            return;
        }

        lista.forEach(function (u) {
            const item = document.createElement("div");
            item.className = "cardAdminItem";
            const foto = u.foto_perfil ? resolverUrlArquivo(u.foto_perfil) : "../assets/usuário.png";

            item.innerHTML = `
                <div class="cardAdminInfo">
                    <img class="miniAvatarAdmin" src="${escaparHtml(foto)}" alt="${escaparHtml(u.nome_completo)}">
                    <div>
                        <h4>${escaparHtml(u.nome_completo)} <span class="badgeTipoConta ${u.tipo === "admin" ? "admin" : ""}">${u.tipo === "admin" ? "Admin" : "Usuário"}</span></h4>
                        <p><strong>E-mail:</strong> ${escaparHtml(u.email)} | <strong>Saldo:</strong> ${formatarMoeda(u.saldo || 0)}</p>
                        <p><strong>Livros criados:</strong> ${Number(u.total_livros || 0)}</p>
                    </div>
                </div>
                <div class="cardAdminAcoes">
                    <button class="btnSalvarLivro btnMenor btnVerUsuarioAdmin" type="button">Ver Detalhes e Livros</button>
                </div>
            `;

            item.querySelector(".miniAvatarAdmin").addEventListener("error", function (e) {
                e.target.src = "../assets/usuário.png";
            });

            item.querySelector(".btnVerUsuarioAdmin").addEventListener("click", function () {
                abrirDetalhesUsuarioAdmin(u.id);
            });

            container.appendChild(item);
        });
    }

    async function carregarUsuariosAdmin() {
        const container = document.getElementById("listaAdminUsuarios");
        container.innerHTML = `<p class="avisoStatus">Carregando usuários...</p>`;
        try {
            const resp = await fetch(`${API_URL}/admin/users`, {
                headers: obterHeadersAuth(false)
            });
            if (!resp.ok) throw new Error();
            todosUsuariosAdmin = await resp.json();
            filtrarUsuariosAdmin();
        } catch (erro) {
            container.innerHTML = `<p class="avisoStatus">Erro ao carregar lista de usuários.</p>`;
        }
    }

    function filtrarUsuariosAdmin() {
        const termo = (document.getElementById("filtroAdminUsuarios").value || "").toLowerCase().trim();
        if (!termo) {
            renderizarUsuariosAdmin(todosUsuariosAdmin);
            return;
        }
        const filtrados = todosUsuariosAdmin.filter(u =>
            (u.nome_completo || "").toLowerCase().includes(termo) ||
            (u.email || "").toLowerCase().includes(termo)
        );
        renderizarUsuariosAdmin(filtrados);
    }

    document.getElementById("filtroAdminUsuarios").addEventListener("input", filtrarUsuariosAdmin);

    const formUploadMusicaAdmin = document.getElementById("formUploadMusicaAdmin");
    formUploadMusicaAdmin.addEventListener("submit", async function (e) {
        e.preventDefault();
        const titulo = document.getElementById("tituloMusicaAdmin").value.trim();
        const arquivo = document.getElementById("arquivoMusicaAdmin").files[0];
        const statusEl = document.getElementById("statusUploadMusicaAdmin");
        if (!titulo || !arquivo) return;

        const btn = formUploadMusicaAdmin.querySelector('button[type="submit"]');
        btn.disabled = true;
        btn.textContent = "Publicando...";
        statusEl.style.color = "#333333";
        statusEl.textContent = "Enviando áudio...";

        try {
            const arquivo_base64 = await lerArquivoComoDataUrl(arquivo);
            const resp = await fetch(`${API_URL}/musicas/admin`, {
                method: "POST",
                headers: obterHeadersAuth(true),
                body: JSON.stringify({
                    titulo,
                    nome_arquivo: arquivo.name,
                    arquivo_base64
                })
            });
            const dados = await resp.json();
            if (!resp.ok) {
                statusEl.style.color = "#b30000";
                statusEl.textContent = dados.mensagem || "Erro ao enviar música.";
            } else {
                statusEl.style.color = "#1b6b28";
                statusEl.textContent = dados.mensagem || "Música publicada!";
                formUploadMusicaAdmin.reset();
                carregarMusicasAtivasAdmin();
                carregarListaMusicasGlobal(true);
            }
        } catch (erro) {
            statusEl.style.color = "#b30000";
            statusEl.textContent = "Erro de conexão ao enviar música.";
        } finally {
            btn.disabled = false;
            btn.textContent = "Publicar Música";
        }
    });

    async function carregarSolicitacoesMusicasAdmin() {
        const container = document.getElementById("listaSolicitacoesMusicasAdmin");
        container.innerHTML = `<p class="avisoStatus">Carregando solicitações...</p>`;
        try {
            const resp = await fetch(`${API_URL}/musicas/solicitacoes`, {
                headers: obterHeadersAuth(false)
            });
            if (!resp.ok) throw new Error();
            const lista = await resp.json();

            container.innerHTML = "";
            if (lista.length === 0) {
                container.innerHTML = `<p class="avisoStatus">Nenhuma solicitação de música registrada.</p>`;
                return;
            }

            const token = obterToken();

            lista.forEach(function (sol) {
                const card = document.createElement("div");
                card.className = "itemSolicitacaoAdmin";
                const audioUrl = `${API_URL}/musicas/solicitacoes/${sol.id}/audio?token=${encodeURIComponent(token)}`;

                card.innerHTML = `
                    <div class="itemSolicitacaoAdminTopo">
                        <div>
                            <strong>${escaparHtml(sol.titulo)}</strong>
                            <p style="font-size: 13px;">Enviado por: ${escaparHtml(sol.usuario_nome || "Usuário")} (${escaparHtml(sol.usuario_email || "")})</p>
                            <small>${escaparHtml(formatarDataHora(sol.criado_em))}</small>
                        </div>
                        <span class="statusPill ${escaparHtml(sol.status)}">${escaparHtml(sol.status)}</span>
                    </div>
                    ${sol.status === "pendente"
                        ? `
                            <audio class="audioPreviewAdmin" controls preload="none" src="${escaparHtml(audioUrl)}"></audio>
                            <div class="cardAdminAcoes">
                                <button class="btnComprarLivro btnMenor btnAceitarMusica" type="button">Aceitar</button>
                                <button class="btnPerigo btnMenor btnRecusarMusica" type="button">Recusar e Apagar</button>
                            </div>
                        `
                        : ""
                    }
                `;

                const audioPrev = card.querySelector(".audioPreviewAdmin");
                if (audioPrev) {
                    audioPrev.addEventListener("play", function () {
                        if (!playerGlobalSite.audio.paused) {
                            playerGlobalSite.audio.pause();
                        }
                    });
                }

                const btnAceitar = card.querySelector(".btnAceitarMusica");
                if (btnAceitar) {
                    btnAceitar.addEventListener("click", async function () {
                        btnAceitar.disabled = true;
                        const r = await fetch(`${API_URL}/musicas/solicitacoes/${sol.id}/aprovar`, {
                            method: "POST",
                            headers: obterHeadersAuth(false)
                        });
                        const d = await r.json();
                        alert(d.mensagem || "Processado!");
                        carregarSolicitacoesMusicasAdmin();
                        carregarMusicasAtivasAdmin();
                        carregarListaMusicasGlobal(true);
                    });
                }

                const btnRecusar = card.querySelector(".btnRecusarMusica");
                if (btnRecusar) {
                    btnRecusar.addEventListener("click", async function () {
                        if (!confirm(`Recusar "${sol.titulo}" e apagar o arquivo de áudio do servidor?`)) return;
                        btnRecusar.disabled = true;
                        const r = await fetch(`${API_URL}/musicas/solicitacoes/${sol.id}/recusar`, {
                            method: "POST",
                            headers: obterHeadersAuth(false)
                        });
                        const d = await r.json();
                        alert(d.mensagem || "Recusada!");
                        carregarSolicitacoesMusicasAdmin();
                    });
                }

                container.appendChild(card);
            });
        } catch (erro) {
            container.innerHTML = `<p class="avisoStatus">Erro ao carregar solicitações de músicas.</p>`;
        }
    }

    async function carregarMusicasAtivasAdmin() {
        const container = document.getElementById("listaMusicasAtivasAdmin");
        if (!container) return;
        container.innerHTML = `<p class="avisoStatus">Carregando músicas...</p>`;
        try {
            const resp = await fetch(`${API_URL}/musicas`);
            if (!resp.ok) throw new Error();
            const lista = await resp.json();

            container.innerHTML = "";
            if (lista.length === 0) {
                container.innerHTML = `<p class="avisoStatus">Nenhuma música publicada no site.</p>`;
                return;
            }

            lista.forEach(function (musica) {
                const urlAudio = resolverUrlArquivo(musica.url);
                const card = document.createElement("div");
                card.className = "itemSolicitacaoAdmin";
                card.innerHTML = `
                    <div class="itemSolicitacaoAdminTopo">
                        <div>
                            <strong>${escaparHtml(musica.nome)}</strong>
                            <p style="font-size: 12px; color: #555555;">${escaparHtml(musica.arquivo)}</p>
                        </div>
                        <button class="btnPerigo btnMenor btnDeletarMusicaAdmin" type="button">Deletar Música</button>
                    </div>
                    <audio class="audioPreviewAdmin" controls preload="none" src="${escaparHtml(urlAudio)}"></audio>
                `;

                const audioPrev = card.querySelector(".audioPreviewAdmin");
                if (audioPrev) {
                    audioPrev.addEventListener("play", function () {
                        if (!playerGlobalSite.audio.paused) {
                            playerGlobalSite.audio.pause();
                        }
                    });
                }

                card.querySelector(".btnDeletarMusicaAdmin").addEventListener("click", async function () {
                    if (!confirm(`Deseja realmente deletar a música "${musica.nome}" do site? O arquivo será removido do servidor.`)) {
                        return;
                    }
                    try {
                        const r = await fetch(`${API_URL}/musicas/admin`, {
                            method: "DELETE",
                            headers: obterHeadersAuth(true),
                            body: JSON.stringify({ arquivo: musica.arquivo })
                        });
                        const d = await r.json();
                        if (!r.ok) {
                            alert(d.mensagem || "Erro ao deletar música.");
                            return;
                        }
                        if (playerGlobalSite.urlCarregada === urlAudio) {
                            pararMusicaGlobal();
                        }
                        alert(d.mensagem || "Música deletada com sucesso!");
                        carregarMusicasAtivasAdmin();
                        carregarListaMusicasGlobal(true);
                    } catch (erro) {
                        alert("Erro de conexão ao deletar música.");
                    }
                });

                container.appendChild(card);
            });
        } catch (erro) {
            container.innerHTML = `<p class="avisoStatus">Erro ao carregar músicas ativas.</p>`;
        }
    }

    let imagemNovoGeneroPadronizada = "";
    const inputNomeGeneroAdmin = document.getElementById("nomeGeneroAdmin");
    const inputImgGeneroAdmin = document.getElementById("imagemGeneroAdmin");
    const previewNovoBox = document.getElementById("previewNovoGeneroBox");
    const previewNovoImg = document.getElementById("previewNovoGeneroImg");
    const previewNovoTexto = document.getElementById("previewNovoGeneroTexto");

    inputNomeGeneroAdmin.addEventListener("input", function () {
        previewNovoTexto.textContent = inputNomeGeneroAdmin.value.trim();
    });

    inputImgGeneroAdmin.addEventListener("change", async function () {
        const arq = inputImgGeneroAdmin.files[0];
        if (!arq) {
            imagemNovoGeneroPadronizada = "";
            previewNovoBox.style.display = "none";
            return;
        }
        imagemNovoGeneroPadronizada = await padronizarImagemGenero(arq);
        previewNovoImg.src = imagemNovoGeneroPadronizada;
        previewNovoTexto.textContent = inputNomeGeneroAdmin.value.trim() || "Prévia";
        previewNovoBox.style.display = "block";
    });

    const formCriarGeneroAdmin = document.getElementById("formCriarGeneroAdmin");
    formCriarGeneroAdmin.addEventListener("submit", async function (e) {
        e.preventDefault();
        const nome = inputNomeGeneroAdmin.value.trim();
        const statusEl = document.getElementById("statusCriarGeneroAdmin");
        if (!nome || !imagemNovoGeneroPadronizada) {
            statusEl.style.color = "#b30000";
            statusEl.textContent = "Informe o nome e selecione uma imagem.";
            return;
        }

        try {
            const resp = await fetch(`${API_URL}/generos`, {
                method: "POST",
                headers: obterHeadersAuth(true),
                body: JSON.stringify({
                    nome,
                    imagem_base64: imagemNovoGeneroPadronizada
                })
            });
            const dados = await resp.json();
            if (!resp.ok) {
                statusEl.style.color = "#b30000";
                statusEl.textContent = dados.mensagem || "Erro ao criar gênero.";
                return;
            }
            statusEl.style.color = "#1b6b28";
            statusEl.textContent = `Gênero "${dados.nome}" criado com sucesso!`;
            formCriarGeneroAdmin.reset();
            imagemNovoGeneroPadronizada = "";
            previewNovoBox.style.display = "none";
            carregarGenerosAtivosAdmin();
        } catch (erro) {
            statusEl.style.color = "#b30000";
            statusEl.textContent = "Erro de conexão ao criar gênero.";
        }
    });

    let solicitacaoGeneroParaAprovar = null;
    let imagemAprovarGeneroPadronizada = "";
    const modalAprovarGenero = document.getElementById("modalAprovarGeneroAdmin");
    const inputImgAprovarGenero = document.getElementById("imagemAprovarGeneroAdmin");
    const inputNomeFinalGenero = document.getElementById("nomeFinalGeneroAprovar");
    const previewAprovarBox = document.getElementById("previewAprovarGeneroBox");
    const previewAprovarImg = document.getElementById("previewAprovarGeneroImg");
    const previewAprovarTexto = document.getElementById("previewAprovarGeneroTexto");

    function fecharModalAprovarGenero() {
        modalAprovarGenero.classList.remove("aberto");
        solicitacaoGeneroParaAprovar = null;
        imagemAprovarGeneroPadronizada = "";
        document.getElementById("formAprovarGeneroAdmin").reset();
        previewAprovarBox.style.display = "none";
        document.getElementById("statusAprovarGeneroAdmin").textContent = "";
    }

    document.getElementById("btnFecharModalAprovarGenero").addEventListener("click", fecharModalAprovarGenero);
    document.getElementById("btnCancelarAprovarGenero").addEventListener("click", fecharModalAprovarGenero);
    modalAprovarGenero.addEventListener("click", function (e) {
        if (e.target === modalAprovarGenero) fecharModalAprovarGenero();
    });

    inputNomeFinalGenero.addEventListener("input", function () {
        previewAprovarTexto.textContent = inputNomeFinalGenero.value.trim();
    });

    inputImgAprovarGenero.addEventListener("change", async function () {
        const arq = inputImgAprovarGenero.files[0];
        if (!arq) {
            imagemAprovarGeneroPadronizada = "";
            previewAprovarBox.style.display = "none";
            return;
        }
        imagemAprovarGeneroPadronizada = await padronizarImagemGenero(arq);
        previewAprovarImg.src = imagemAprovarGeneroPadronizada;
        previewAprovarTexto.textContent = inputNomeFinalGenero.value.trim();
        previewAprovarBox.style.display = "block";
    });

    document.getElementById("formAprovarGeneroAdmin").addEventListener("submit", async function (e) {
        e.preventDefault();
        if (!solicitacaoGeneroParaAprovar) return;
        const statusEl = document.getElementById("statusAprovarGeneroAdmin");
        const nomeFinal = inputNomeFinalGenero.value.trim();

        if (!nomeFinal || !imagemAprovarGeneroPadronizada) {
            statusEl.style.color = "#b30000";
            statusEl.textContent = "Selecione a imagem representativa do gênero.";
            return;
        }

        try {
            const resp = await fetch(`${API_URL}/generos/solicitacoes/${solicitacaoGeneroParaAprovar.id}/aprovar`, {
                method: "POST",
                headers: obterHeadersAuth(true),
                body: JSON.stringify({
                    nome_genero: nomeFinal,
                    imagem_base64: imagemAprovarGeneroPadronizada
                })
            });
            const dados = await resp.json();
            if (!resp.ok) {
                statusEl.style.color = "#b30000";
                statusEl.textContent = dados.mensagem || "Erro ao aprovar gênero.";
                return;
            }
            alert(dados.mensagem || "Gênero aprovado e criado!");
            fecharModalAprovarGenero();
            carregarSolicitacoesGenerosAdmin();
            carregarGenerosAtivosAdmin();
        } catch (erro) {
            statusEl.style.color = "#b30000";
            statusEl.textContent = "Erro de conexão.";
        }
    });

    async function carregarSolicitacoesGenerosAdmin() {
        const container = document.getElementById("listaSolicitacoesGenerosAdmin");
        container.innerHTML = `<p class="avisoStatus">Carregando solicitações...</p>`;
        try {
            const resp = await fetch(`${API_URL}/generos/solicitacoes`, {
                headers: obterHeadersAuth(false)
            });
            if (!resp.ok) throw new Error();
            const lista = await resp.json();

            container.innerHTML = "";
            if (lista.length === 0) {
                container.innerHTML = `<p class="avisoStatus">Nenhuma sugestão de gênero registrada.</p>`;
                return;
            }

            lista.forEach(function (sol) {
                const card = document.createElement("div");
                card.className = "itemSolicitacaoAdmin";
                card.innerHTML = `
                    <div class="itemSolicitacaoAdminTopo">
                        <div>
                            <strong>${escaparHtml(sol.nome_genero)}</strong>
                            <p style="font-size: 13px;">Sugerido por: ${escaparHtml(sol.usuario_nome || "Usuário")} (${escaparHtml(sol.usuario_email || "")})</p>
                            <small>${escaparHtml(formatarDataHora(sol.criado_em))}</small>
                        </div>
                        <span class="statusPill ${escaparHtml(sol.status)}">${escaparHtml(sol.status)}</span>
                    </div>
                    ${sol.status === "pendente"
                        ? `
                            <div class="cardAdminAcoes">
                                <button class="btnComprarLivro btnMenor btnAceitarGenero" type="button">Aceitar (Enviar Imagem)</button>
                                <button class="btnPerigo btnMenor btnRecusarGenero" type="button">Recusar</button>
                            </div>
                        `
                        : ""
                    }
                `;

                const btnAceitar = card.querySelector(".btnAceitarGenero");
                if (btnAceitar) {
                    btnAceitar.addEventListener("click", function () {
                        solicitacaoGeneroParaAprovar = sol;
                        document.getElementById("textoAprovarGeneroAdmin").textContent =
                            `Solicitação de ${sol.usuario_nome || "Usuário"} para o gênero "${sol.nome_genero}". Envie a imagem padronizada para publicar.`;
                        inputNomeFinalGenero.value = sol.nome_genero;
                        previewAprovarTexto.textContent = sol.nome_genero;
                        modalAprovarGenero.classList.add("aberto");
                    });
                }

                const btnRecusar = card.querySelector(".btnRecusarGenero");
                if (btnRecusar) {
                    btnRecusar.addEventListener("click", async function () {
                        if (!confirm(`Recusar a sugestão de gênero "${sol.nome_genero}"?`)) return;
                        const r = await fetch(`${API_URL}/generos/solicitacoes/${sol.id}/recusar`, {
                            method: "POST",
                            headers: obterHeadersAuth(false)
                        });
                        const d = await r.json();
                        alert(d.mensagem || "Solicitação recusada.");
                        carregarSolicitacoesGenerosAdmin();
                    });
                }

                container.appendChild(card);
            });
        } catch (erro) {
            container.innerHTML = `<p class="avisoStatus">Erro ao carregar solicitações de gêneros.</p>`;
        }
    }

    async function carregarGenerosAtivosAdmin() {
        const grade = document.getElementById("listaGenerosAtivosAdmin");
        if (!grade) return;
        try {
            const resp = await fetch(`${API_URL}/generos`);
            if (!resp.ok) throw new Error();
            const lista = await resp.json();
            const visuais = lista.filter(g => g.imagem);
            grade.innerHTML = "";
            if (visuais.length === 0) {
                grade.innerHTML = `<p class="avisoStatus">Nenhum gênero visual cadastrado.</p>`;
                return;
            }
            visuais.forEach(function (g) {
                const wrapper = document.createElement("div");
                wrapper.className = "cardGeneroAdminWrapper";

                const card = criarCardGeneroElemento(g);
                card.classList.add("cardGeneroPreview");

                const btnDel = document.createElement("button");
                btnDel.type = "button";
                btnDel.className = "btnPerigo btnDeletarGeneroCard";
                btnDel.textContent = `Deletar "${g.nome}"`;
                btnDel.addEventListener("click", async function () {
                    if (!confirm(`Deseja realmente deletar o gênero "${g.nome}"? Os livros continuarão existindo, mas perderão esse gênero.`)) {
                        return;
                    }
                    try {
                        const r = await fetch(`${API_URL}/generos/${g.id}`, {
                            method: "DELETE",
                            headers: obterHeadersAuth(false)
                        });
                        const d = await r.json();
                        if (!r.ok) {
                            alert(d.mensagem || "Erro ao deletar gênero.");
                            return;
                        }
                        alert(d.mensagem || "Gênero deletado com sucesso!");
                        carregarGenerosAtivosAdmin();
                    } catch (erro) {
                        alert("Erro de conexão ao deletar gênero.");
                    }
                });

                wrapper.appendChild(card);
                wrapper.appendChild(btnDel);
                grade.appendChild(wrapper);
            });
        } catch (erro) {
            grade.innerHTML = `<p class="avisoStatus">Erro ao carregar gêneros.</p>`;
        }
    }

    let conversaSuporteSelecionadaId = null;

    async function carregarConversasSuporteAdmin() {
        const listaEl = document.getElementById("listaConversasSuporteAdmin");
        listaEl.innerHTML = `<p class="avisoStatus">Carregando conversas...</p>`;
        try {
            const resp = await fetch(`${API_URL}/suporte/admin/conversas`, {
                headers: obterHeadersAuth(false)
            });
            if (!resp.ok) throw new Error();
            const conversas = await resp.json();

            listaEl.innerHTML = "";
            if (conversas.length === 0) {
                listaEl.innerHTML = `<p class="avisoStatus">Nenhuma mensagem de suporte recebida ainda.</p>`;
                return;
            }

            conversas.forEach(function (conv) {
                const item = document.createElement("div");
                item.className = Number(conversaSuporteSelecionadaId) === Number(conv.usuarios_id)
                    ? "itemConversaAdmin ativa"
                    : "itemConversaAdmin";

                const pendentes = Number(conv.nao_respondidas || 0);
                item.innerHTML = `
                    <div class="itemConversaAdminTopo">
                        <strong>${escaparHtml(conv.nome_completo)}</strong>
                        ${pendentes > 0 ? `<span class="badgeNotifHeader">${pendentes} nova(s)</span>` : ""}
                    </div>
                    <p>${escaparHtml(conv.ultima_mensagem || "")}</p>
                    <small>${escaparHtml(formatarDataHora(conv.ultima_data))}</small>
                `;

                item.addEventListener("click", function () {
                    abrirConversaSuporteAdmin(conv.usuarios_id);
                });

                listaEl.appendChild(item);
            });
        } catch (erro) {
            listaEl.innerHTML = `<p class="avisoStatus">Erro ao carregar conversas de suporte.</p>`;
        }
    }

    async function abrirConversaSuporteAdmin(usuarioId) {
        conversaSuporteSelecionadaId = usuarioId;
        const cabecalho = document.getElementById("cabecalhoChatAdmin");
        const msgsEl = document.getElementById("mensagensConversaAdmin");
        const formResp = document.getElementById("formResponderSuporteAdmin");

        msgsEl.innerHTML = `<p class="avisoStatus">Carregando mensagens...</p>`;

        try {
            const resp = await fetch(`${API_URL}/suporte/admin/conversas/${usuarioId}`, {
                headers: obterHeadersAuth(false)
            });
            if (!resp.ok) throw new Error();
            const dados = await resp.json();

            cabecalho.innerHTML = `
                <h3>${escaparHtml(dados.usuario.nome_completo)}</h3>
                <p style="font-family: Arial, Helvetica, sans-serif; font-size: 13px;">${escaparHtml(dados.usuario.email)}</p>
            `;

            msgsEl.innerHTML = "";
            dados.mensagens.forEach(function (m) {
                const bolha = document.createElement("div");
                const ehAdmin = m.remetente_tipo === "admin";
                bolha.className = ehAdmin ? "bolhaChat admin" : "bolhaChat usuario";
                bolha.innerHTML = `
                    <div class="bolhaChatTopo">
                        <strong>${ehAdmin ? "Administrador (Você)" : escaparHtml(dados.usuario.nome_completo)}</strong>
                        <span>${escaparHtml(formatarDataHora(m.criado_em))}</span>
                    </div>
                    <p>${escaparHtml(m.mensagem)}</p>
                `;
                msgsEl.appendChild(bolha);
            });

            msgsEl.scrollTop = msgsEl.scrollHeight;
            formResp.style.display = "flex";
            carregarConversasSuporteAdmin();
        } catch (erro) {
            msgsEl.innerHTML = `<p class="avisoStatus">Erro ao carregar conversa.</p>`;
        }
    }

    document.getElementById("formResponderSuporteAdmin").addEventListener("submit", async function (e) {
        e.preventDefault();
        if (!conversaSuporteSelecionadaId) return;
        const input = document.getElementById("inputRespostaSuporteAdmin");
        const mensagem = input.value.trim();
        if (!mensagem) return;

        try {
            const resp = await fetch(`${API_URL}/suporte/admin/responder/${conversaSuporteSelecionadaId}`, {
                method: "POST",
                headers: obterHeadersAuth(true),
                body: JSON.stringify({ mensagem })
            });
            const dados = await resp.json();
            if (!resp.ok) {
                alert(dados.mensagem || "Erro ao enviar resposta.");
                return;
            }
            input.value = "";
            abrirConversaSuporteAdmin(conversaSuporteSelecionadaId);
        } catch (erro) {
            alert("Erro de conexão ao responder suporte.");
        }
    });

    document.getElementById("btnRecarregarSuporteAdmin").addEventListener("click", carregarConversasSuporteAdmin);

    abrirAba("abaAdminLivros");
}

let navegacaoEmAndamento = false;
let navegacaoGlobalConfigurada = false;
let caminhoCarregadoAtual = window.location.pathname + window.location.search;

function inicializarPaginaAtual() {
    if (!verificarLogin()) return;

    if (!document.getElementById("listaMusicasPlayer")) {
        playerGlobalSite.uiPrincipal = null;
    }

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
    iniciarPerfil();
    iniciarPainelAdmin();
    atualizarMiniPlayerUI();
}

async function navegarParaPagina(destino, adicionarHistorico = true) {
    if (navegacaoEmAndamento) return;

    let urlResolvida;
    try {
        urlResolvida = new URL(destino, window.location.href);
    } catch (erro) {
        window.location.href = destino;
        return;
    }

    if (urlResolvida.origin !== window.location.origin) {
        window.location.href = urlResolvida.href;
        return;
    }

    const paginaDestino = urlResolvida.pathname.split("/").pop().toLowerCase();
    if (!paginaDestino.endsWith(".html") || ehPaginaPublicaAtual(urlResolvida.pathname)) {
        if (ehPaginaPublicaAtual(urlResolvida.pathname)) {
            pararMusicaGlobal();
        }
        window.location.href = urlResolvida.href;
        return;
    }

    if (paginaDestino === "admin.html" && !ehUsuarioAdmin()) {
        navegarParaPagina("menuPrincipal.html", adicionarHistorico);
        return;
    }

    if ((urlResolvida.pathname + urlResolvida.search) === caminhoCarregadoAtual) {
        if (urlResolvida.hash) {
            if (adicionarHistorico) {
                history.pushState({ url: urlResolvida.href }, "", urlResolvida.href);
            }
            const alvoHash = document.getElementById(urlResolvida.hash.slice(1));
            if (alvoHash) {
                alvoHash.scrollIntoView({ behavior: "smooth" });
            }
        }
        return;
    }

    navegacaoEmAndamento = true;
    try {
        const resposta = await fetch(urlResolvida.pathname + urlResolvida.search, {
            cache: "no-cache"
        });
        if (!resposta.ok) {
            throw new Error("Falha ao carregar página");
        }
        const html = await resposta.text();
        const parser = new DOMParser();
        const novoDoc = parser.parseFromString(html, "text/html");

        novoDoc.querySelectorAll("script").forEach(function (s) {
            s.remove();
        });

        if (document.fullscreenElement) {
            document.exitFullscreen().catch(function () {});
        }

        if (limparTecladoLeitor) {
            limparTecladoLeitor();
            limparTecladoLeitor = null;
        }

        const miniPlayer = document.getElementById("miniPlayerGlobal");
        const scriptsAtuais = Array.from(document.body.querySelectorAll(":scope > script"));

        document.title = novoDoc.title || document.title;

        Array.from(document.body.childNodes).forEach(function (no) {
            if (no === miniPlayer) return;
            if (scriptsAtuais.includes(no)) return;
            document.body.removeChild(no);
        });

        const fragmento = document.createDocumentFragment();
        Array.from(novoDoc.body.childNodes).forEach(function (no) {
            fragmento.appendChild(document.importNode(no, true));
        });

        if (miniPlayer) {
            document.body.insertBefore(fragmento, miniPlayer);
        } else if (scriptsAtuais.length > 0) {
            document.body.insertBefore(fragmento, scriptsAtuais[0]);
        } else {
            document.body.appendChild(fragmento);
        }

        if (adicionarHistorico) {
            history.pushState({ url: urlResolvida.href }, "", urlResolvida.href);
        }

        caminhoCarregadoAtual = urlResolvida.pathname + urlResolvida.search;

        inicializarPaginaAtual();

        if (urlResolvida.hash) {
            const alvo = document.getElementById(urlResolvida.hash.slice(1));
            if (alvo) {
                alvo.scrollIntoView({ behavior: "smooth" });
            } else {
                window.scrollTo(0, 0);
            }
        } else {
            window.scrollTo(0, 0);
        }
    } catch (erro) {
        salvarEstadoMusica(true);
        window.location.href = urlResolvida.href;
    } finally {
        navegacaoEmAndamento = false;
    }
}

function configurarNavegacaoContinua() {
    if (navegacaoGlobalConfigurada) return;
    navegacaoGlobalConfigurada = true;

    document.addEventListener("click", function (evento) {
        if (evento.defaultPrevented) return;
        if (evento.button !== 0 || evento.metaKey || evento.ctrlKey || evento.shiftKey || evento.altKey) return;

        const link = evento.target.closest("a[href]");
        if (!link) return;
        if (link.id === "btnSair") return;
        if (link.hasAttribute("download")) return;
        const target = link.getAttribute("target");
        if (target && target !== "_self") return;

        const href = link.getAttribute("href");
        if (!href || href.startsWith("#") || href.startsWith("javascript:") || href.startsWith("mailto:")) return;

        let urlDestino;
        try {
            urlDestino = new URL(link.href, window.location.href);
        } catch (erro) {
            return;
        }

        if (urlDestino.origin !== window.location.origin) return;
        const pagina = urlDestino.pathname.split("/").pop().toLowerCase();
        if (!pagina.endsWith(".html") || ehPaginaPublicaAtual(urlDestino.pathname)) return;
        if (ehPaginaPublicaAtual()) return;

        evento.preventDefault();
        navegarParaPagina(urlDestino.href, true);
    });

    window.addEventListener("popstate", function () {
        if (ehPaginaPublicaAtual()) {
            pararMusicaGlobal();
            window.location.reload();
            return;
        }
        navegarParaPagina(window.location.href, false);
    });
}

document.addEventListener("DOMContentLoaded", function () {
    inicializarEventosAudioGlobal();
    configurarNavegacaoContinua();
    inicializarPaginaAtual();
    restaurarEstadoMusicaSeExistir();
});
