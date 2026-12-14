document.addEventListener("DOMContentLoaded", () => {

  /* ---------- Atalhos e utilitários ---------- */
  const $ = (seletor, base = document) => base.querySelector(seletor);
  const $$ = (seletor, base = document) => [...base.querySelectorAll(seletor)];

  const moeda = (v) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const semAcento = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const slug = (t) => semAcento(t).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function ler(chave, padrao) {
    try {
      const valor = JSON.parse(localStorage.getItem(chave));
      return valor ?? padrao;
    } catch (e) {
      return padrao;
    }
  }
  function salvar(chave, valor) {
    try { localStorage.setItem(chave, JSON.stringify(valor)); } catch (e) { /* sem storage */ }
  }


  /* ---------- 1. Menu mobile ---------- */
  const botaoMenu = $(".menu1");
  const menu = $("#menu");

  function fecharMenu() {
    menu.classList.remove("aberto");
    botaoMenu.setAttribute("aria-expanded", "false");
    botaoMenu.setAttribute("aria-label", "Abrir menu");
  }

  botaoMenu.addEventListener("click", () => {
    const abrindo = !menu.classList.contains("aberto");
    menu.classList.toggle("aberto", abrindo);
    botaoMenu.setAttribute("aria-expanded", String(abrindo));
    botaoMenu.setAttribute("aria-label", abrindo ? "Fechar menu" : "Abrir menu");
  });
  $$("a", menu).forEach((link) => link.addEventListener("click", fecharMenu));


  /* ---------- 2. Banner ----------
     Só coloque as imagens na pasta assets com estes nomes.
     Se existir mais de uma, o banner troca sozinho e as bolinhas aparecem.
     Se existir só a primeira (a do HTML), nada passa e não aparece bolinha. */
  const bannerImg = $(".bannerImg");
  const caixaPontos = $(".slidesBanner");
  const SLIDES = [
    bannerImg.getAttribute("src"), // 1º slide = a imagem que já está no HTML
    "assets/banner-2.jpg",
    "assets/banner-3.jpg",
    "assets/banner-4.jpg",
    "assets/banner-5.jpg"
  ];
  const INTERVALO = 6000; // tempo entre slides (ms)

  let slidesOk = [SLIDES[0]];
  let atual = 0;
  let timer = null;

  function mostrarSlide(i) {
    if (i === atual) return;
    bannerImg.classList.add("trocando");
    setTimeout(() => {
      bannerImg.src = slidesOk[i];
      bannerImg.classList.remove("trocando");
    }, 400);
    $$("button", caixaPontos).forEach((p, n) => p.classList.toggle("botaoRolagem", n === i));
    atual = i;
  }

  function iniciarRodizio() {
    clearInterval(timer);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    timer = setInterval(() => mostrarSlide((atual + 1) % slidesOk.length), INTERVALO);
  }

  const imagemExiste = (src) => new Promise((ok) => {
    const teste = new Image();
    teste.onload = () => ok(src);
    teste.onerror = () => ok(null);
    teste.src = src;
  });

  Promise.all(SLIDES.slice(1).map(imagemExiste)).then((resultado) => {
    slidesOk = [SLIDES[0], ...resultado.filter(Boolean)];
    if (slidesOk.length < 2) return;

    caixaPontos.innerHTML = "";
    slidesOk.forEach((_, i) => {
      const ponto = document.createElement("button");
      ponto.type = "button";
      ponto.setAttribute("role", "tab");
      ponto.setAttribute("aria-label", "Slide " + (i + 1));
      if (i === 0) ponto.className = "botaoRolagem";
      ponto.addEventListener("click", () => { mostrarSlide(i); iniciarRodizio(); });
      caixaPontos.appendChild(ponto);
    });
    caixaPontos.hidden = false;
    iniciarRodizio();
  });


  /* ---------- 3. Produtos (lidos direto do HTML) ---------- */
  const produtos = $$(".product").map((el) => {
    const nome = $("h3", el).textContent.trim();
    const preco = parseFloat($(".productPrice", el).textContent.replace(/[^\d,]/g, "").replace(",", "."));
    const img = $(".productMedia img", el).getAttribute("src");
    const id = slug(nome);
    el.dataset.id = id;
    return { id, nome, preco, img, el };
  });
  const porId = Object.fromEntries(produtos.map((p) => [p.id, p]));


  /* ---------- 4. Painéis: busca, favoritos e sacola ---------- */
  const fundo = $("#fundoPainel");
  const busca = $("#busca");
  const painelFavoritos = $("#painelFavoritos");
  const painelCarrinho = $("#painelCarrinho");
  const todosPaineis = [busca, painelFavoritos, painelCarrinho];
  let abridor = null;
  let posicaoScroll = 0; // onde a página estava quando o painel abriu

  function abrir(painel, botao) {
    fecharTudo(false);
    posicaoScroll = window.scrollY;
    abridor = botao;
    painel.classList.add("aberto");
    painel.setAttribute("aria-hidden", "false");
    fundo.classList.add("aberto");
    document.body.classList.add("travado");
    setTimeout(() => {
      const foco = $("input", painel) || $(".fecharPainel", painel);
      if (foco) foco.focus({ preventScroll: true });
    }, 80);
  }

  function fecharTudo(devolverFoco = true) {
    const estavaTravado = document.body.classList.contains("travado");
    todosPaineis.forEach((p) => {
      p.classList.remove("aberto");
      p.setAttribute("aria-hidden", "true");
    });
    fundo.classList.remove("aberto");
    document.body.classList.remove("travado");
    // volta exatamente para onde a pessoa estava na página
    if (estavaTravado) window.scrollTo({ top: posicaoScroll, behavior: "instant" });
    if (devolverFoco && abridor) abridor.focus({ preventScroll: true });
    abridor = null;
  }

  $("#botaoBusca").addEventListener("click", (e) => abrir(busca, e.currentTarget));
  $("#botaoFavoritos").addEventListener("click", (e) => abrir(painelFavoritos, e.currentTarget));
  $("#botaoCarrinho").addEventListener("click", (e) => abrir(painelCarrinho, e.currentTarget));
  $$(".fecharPainel").forEach((b) => b.addEventListener("click", () => fecharTudo()));
  $("#fecharBusca").addEventListener("click", () => fecharTudo());
  fundo.addEventListener("click", () => fecharTudo());
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { fecharTudo(); fecharMenu(); }
  });


  /* ---------- 5. Sacola (carrinho) ---------- */
  let sacola = ler("lumieSacola", []);
  if (!Array.isArray(sacola)) sacola = [];
  sacola = sacola.filter((i) => i && i.id && i.qtd > 0 && isFinite(i.preco));

  const contador = $("#cartCount");
  const listaCarrinho = $("#listaCarrinho");
  const vazioCarrinho = $("#vazioCarrinho");
  const rodapeCarrinho = $("#rodapeCarrinho");
  const totalCarrinho = $("#totalCarrinho");
  const parcelaCarrinho = $("#parcelaCarrinho");
  const avisoCarrinho = $("#avisoCarrinho");

  function renderSacola(animar) {
    const quantidade = sacola.reduce((s, i) => s + i.qtd, 0);
    const total = sacola.reduce((s, i) => s + i.qtd * i.preco, 0);

    contador.textContent = quantidade;
    contador.hidden = quantidade === 0;
    if (animar) {
      contador.classList.remove("pulsar");
      void contador.offsetWidth; // reinicia a animação
      contador.classList.add("pulsar");
    }

    vazioCarrinho.hidden = sacola.length > 0;
    listaCarrinho.hidden = sacola.length === 0;
    rodapeCarrinho.hidden = sacola.length === 0;
    avisoCarrinho.textContent = "";

    listaCarrinho.innerHTML = sacola.map((i) => `
      <li class="itemPainel" data-id="${esc(i.id)}">
        <img src="${esc(i.img)}" alt="">
        <div>
          <h3>${esc(i.nome)}</h3>
          <p class="itemPreco">${moeda(i.preco * i.qtd)}</p>
          <div class="itemAcoes">
            <div class="quantidade">
              <button type="button" data-acao="menos" aria-label="Diminuir quantidade">−</button>
              <span>${i.qtd}</span>
              <button type="button" data-acao="mais" aria-label="Aumentar quantidade">+</button>
            </div>
            <button type="button" class="itemRemover" data-acao="remover">Remover</button>
          </div>
        </div>
      </li>`).join("");

    totalCarrinho.textContent = moeda(total);
    parcelaCarrinho.textContent = "ou até 12x de " + moeda(total / 12) + " sem juros";
    salvar("lumieSacola", sacola);
  }

  function adicionarNaSacola(id) {
    const p = porId[id];
    if (!p) return;
    const item = sacola.find((i) => i.id === id);
    if (item) item.qtd++;
    else sacola.push({ id, nome: p.nome, preco: p.preco, img: p.img, qtd: 1 });
    renderSacola(true);
  }

  listaCarrinho.addEventListener("click", (e) => {
    const botao = e.target.closest("[data-acao]");
    if (!botao) return;
    const id = botao.closest("[data-id]").dataset.id;
    const item = sacola.find((i) => i.id === id);
    if (!item) return;

    if (botao.dataset.acao === "mais") item.qtd++;
    if (botao.dataset.acao === "menos") item.qtd--;
    if (botao.dataset.acao === "remover") item.qtd = 0;
    sacola = sacola.filter((i) => i.qtd > 0);
    renderSacola(false);
  });

  $("#btnFinalizar").addEventListener("click", () => {
    // Aqui você liga o pagamento/checkout quando tiver um.
    avisoCarrinho.textContent = "Em breve você poderá finalizar sua compra por aqui.";
  });

  produtos.forEach((p) => {
    const botao = $(".btnCarrinho", p.el);
    const textoOriginal = botao.textContent;
    botao.addEventListener("click", () => {
      adicionarNaSacola(p.id);
      botao.textContent = "Adicionado ✓";
      botao.classList.add("adicionado");
      clearTimeout(botao.temporizador);
      botao.temporizador = setTimeout(() => {
        botao.textContent = textoOriginal;
        botao.classList.remove("adicionado");
      }, 1500);
    });
  });


  /* ---------- 6. Favoritos ---------- */
  let favoritos = ler("lumieFavoritos", []);
  if (!Array.isArray(favoritos)) favoritos = [];
  favoritos = favoritos.filter((id) => porId[id]);

  const contadorFav = $("#favCount");
  const listaFavoritos = $("#listaFavoritos");
  const vazioFavoritos = $("#vazioFavoritos");

  function renderFavoritos() {
    // coração de cada produto na página
    produtos.forEach((p) => {
      const ativo = favoritos.includes(p.id);
      const botao = $(".productFavoritar", p.el);
      botao.setAttribute("aria-pressed", String(ativo));
      botao.setAttribute("aria-label", ativo ? "Remover dos favoritos" : "Favoritar");
    });

    contadorFav.textContent = favoritos.length;
    contadorFav.hidden = favoritos.length === 0;
    vazioFavoritos.hidden = favoritos.length > 0;
    listaFavoritos.hidden = favoritos.length === 0;

    listaFavoritos.innerHTML = favoritos.map((id) => {
      const p = porId[id];
      return `
      <li class="itemPainel" data-id="${esc(p.id)}">
        <img src="${esc(p.img)}" alt="">
        <div>
          <h3>${esc(p.nome)}</h3>
          <p class="itemPreco">${moeda(p.preco)}</p>
          <div class="itemAcoes">
            <button type="button" class="btn btnDourado btnPequeno" data-acao="comprar">Adicionar à sacola</button>
            <button type="button" class="itemRemover" data-acao="remover">Remover</button>
          </div>
        </div>
      </li>`;
    }).join("");

    salvar("lumieFavoritos", favoritos);
  }

  function alternarFavorito(id) {
    favoritos = favoritos.includes(id) ? favoritos.filter((f) => f !== id) : [...favoritos, id];
    renderFavoritos();
  }

  produtos.forEach((p) => {
    $(".productFavoritar", p.el).addEventListener("click", () => alternarFavorito(p.id));
  });

  listaFavoritos.addEventListener("click", (e) => {
    const botao = e.target.closest("[data-acao]");
    if (!botao) return;
    const id = botao.closest("[data-id]").dataset.id;
    if (botao.dataset.acao === "remover") alternarFavorito(id);
    if (botao.dataset.acao === "comprar") {
      adicionarNaSacola(id);
      botao.textContent = "Adicionado ✓";
    }
  });


  /* ---------- 7. Busca ---------- */
  const campoBusca = $("#buscaCampo");
  const listaBusca = $("#buscaResultados");

  // Tudo que pode ser encontrado: produtos, categorias e coleções (lidos do HTML)
  const indice = [
    ...produtos.map((p) => ({ tipo: "Produto", nome: p.nome, preco: p.preco, img: p.img, alvo: p.el })),
    ...$$(".categories li").map((li) => ({ tipo: "Categoria", nome: $("strong", li).textContent.trim(), alvo: li })),
    ...$$(".collections li").map((li) => ({
      tipo: "Coleção",
      nome: "Coleção " + $("strong", li).textContent.trim(),
      img: $("img", li) ? $("img", li).getAttribute("src") : "",
      alvo: li
    }))
  ].map((item) => ({ ...item, chave: semAcento(item.nome) }));

  function mensagemBusca(texto) {
    listaBusca.innerHTML = `<li class="buscaMsg">${esc(texto)}</li>`;
  }

  function buscar() {
    const termos = semAcento(campoBusca.value).split(/\s+/).filter(Boolean);
    if (!termos.length) return mensagemBusca("Digite o nome de um produto, categoria ou coleção.");

    // aceita singular/plural parecidos (ex.: "edredom" encontra "edredons")
    const bate = (chave, t) => chave.includes(t) || (t.length >= 5 && chave.includes(t.slice(0, -1)));
    const achados = indice.filter((item) => termos.every((t) => bate(item.chave, t))).slice(0, 8);

    if (!achados.length) return mensagemBusca("Nenhum resultado para “" + campoBusca.value.trim() + "”.");

    listaBusca.innerHTML = achados.map((item) => `
      <li>
        <button type="button" class="resultado" data-i="${indice.indexOf(item)}">
          ${item.img ? `<img src="${esc(item.img)}" alt="">` : ""}
          <span class="resultadoInfo"><small>${item.tipo}</small><strong>${esc(item.nome)}</strong></span>
          ${item.preco ? `<span class="resultadoPreco">${moeda(item.preco)}</span>` : ""}
        </button>
      </li>`).join("");
  }

  function irPara(item) {
    fecharTudo(false);
    item.alvo.scrollIntoView({ behavior: "smooth", block: "center" });
    item.alvo.classList.remove("destaque");
    void item.alvo.offsetWidth;
    item.alvo.classList.add("destaque");
    setTimeout(() => item.alvo.classList.remove("destaque"), 2000);
  }

  campoBusca.addEventListener("input", buscar);
  $("#buscaForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const primeiro = $(".resultado", listaBusca);
    if (primeiro) irPara(indice[primeiro.dataset.i]);
  });
  listaBusca.addEventListener("click", (e) => {
    const botao = e.target.closest(".resultado");
    if (botao) irPara(indice[botao.dataset.i]);
  });
  $("#botaoBusca").addEventListener("click", () => { campoBusca.value = ""; buscar(); });


  /* ---------- 8. Depoimentos (setas) ---------- */
  const trilho = $("#testiTrack");

  function passoDepoimento() {
    const card = $(".testimonial", trilho);
    const gap = parseFloat(getComputedStyle(trilho).columnGap) || 0;
    return card.offsetWidth + gap;
  }

  $("#nextTesti").addEventListener("click", () => {
    const fim = trilho.scrollLeft + trilho.clientWidth >= trilho.scrollWidth - 4;
    if (fim) trilho.scrollTo({ left: 0, behavior: "smooth" });
    else trilho.scrollBy({ left: passoDepoimento(), behavior: "smooth" });
  });

  $("#prevTesti").addEventListener("click", () => {
    if (trilho.scrollLeft <= 4) trilho.scrollTo({ left: trilho.scrollWidth, behavior: "smooth" });
    else trilho.scrollBy({ left: -passoDepoimento(), behavior: "smooth" });
  });


  /* ---------- 9. Newsletter ---------- */
  const formulario = $("#newsletterForm");
  const campoEmail = $("#email");
  const mensagem = $("#newsletterMsg");
  const emailValido = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function avisar(texto, tipo) {
    mensagem.textContent = texto;
    mensagem.className = "newsletterMsg " + tipo;
  }

  formulario.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!emailValido.test(campoEmail.value.trim())) {
      avisar("Digite um e-mail válido, por exemplo nome@email.com.", "erro");
      campoEmail.focus();
      return;
    }
    // Aqui você pode enviar o e-mail para o seu servidor ou ferramenta de e-mail marketing.
    avisar("Cadastro feito! Enviaremos seu cupom de 10% por e-mail.", "sucesso");
    formulario.reset();
  });
  campoEmail.addEventListener("input", () => avisar("", ""));


  /* ---------- Início ---------- */
  renderFavoritos();
  renderSacola(false);
  buscar();

});