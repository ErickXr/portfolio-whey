/* Site de Produto — modelo. © 2026 Enzo Barbatto — Sparo Automações. Uso conforme LICENCA.md.
 *
 * Partes (cada uma funciona sozinha; apague a que o seu site não usar):
 *   1. abertura e menu
 *   2. revelações e títulos que se montam letra por letra
 *   3. trocador de variante: produto, flutuantes, textos e cor do "mundo" mudam juntos
 *   4. o produto que viaja com a rolagem, de parada em parada (só no computador)
 *   5. cartões: o produto salta pra cima do cartão quando ele aparece
 *   6. seleção (o "+" dos cartões) e o fecho
 *   7. monte o seu: toque e o item cai no produto
 *   8. cena presa curta: a lista acende com a rolagem
 *
 * Regra de ouro: sem JavaScript ou com "reduzir movimento", a página já está
 * completa. Tudo aqui só ANIMA o que já está visível.
 */
(() => {
  "use strict";

  const raiz = document.documentElement;
  const reduzido = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const limitar = (v, a, b) => Math.min(b, Math.max(a, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const faixa = (v, a, b) => limitar((v - a) / (b - a), 0, 1);
  const suave = (t) => t * t * (3 - 2 * t);

  /* ---------- 1. abertura e menu ---------- */
  let abriu = false;
  const abrir = () => { if (!abriu) { abriu = true; raiz.classList.add("pronto"); } };
  if (reduzido) abrir();
  else {
    const primeiro = $(".viajante .produto.ativo");
    if (primeiro && !primeiro.complete) primeiro.addEventListener("load", () => setTimeout(abrir, 300), { once: true });
    else setTimeout(abrir, 300);
    setTimeout(abrir, 2200); // nunca prende a pessoa esperando
  }

  const recado = $("#recado");
  let recadoTempo;
  function avisar(texto) {
    if (!recado) return;
    recado.textContent = texto;
    recado.classList.add("visivel");
    clearTimeout(recadoTempo);
    recadoTempo = setTimeout(() => recado.classList.remove("visivel"), 2600);
  }

  const menu = $(".menu");
  if (menu) {
    const aoRolarMenu = () => menu.classList.toggle("rolou", scrollY > 40);
    addEventListener("scroll", aoRolarMenu, { passive: true });
    aoRolarMenu();
  }

  /* ---------- 2. revelações e títulos letra por letra ---------- */
  $$("[data-revela][data-atraso]").forEach((el) => { el.style.transitionDelay = el.dataset.atraso + "ms"; });
  if (!reduzido) {
    $$("[data-letras]").forEach((el) => {
      el.setAttribute("aria-label", el.textContent.replace(/\s+/g, " ").trim());
      let i = 0;
      const quebrar = (no) => {
        [...no.childNodes].forEach((filho) => {
          if (filho.nodeType === 3) {
            const frag = document.createDocumentFragment();
            filho.textContent.split(/(\s+)/).forEach((pedaco) => {
              if (!pedaco) return;
              if (/^\s+$/.test(pedaco)) { frag.append(" "); return; }
              const palavra = document.createElement("span");
              palavra.className = "p";
              palavra.setAttribute("aria-hidden", "true");
              [...pedaco].forEach((ch) => {
                const l = document.createElement("span");
                l.className = "l";
                l.style.setProperty("--i", i++);
                l.textContent = ch;
                palavra.append(l);
              });
              frag.append(palavra);
            });
            filho.replaceWith(frag);
          } else if (filho.nodeType === 1) quebrar(filho);
        });
      };
      quebrar(el);
    });
  }
  const alvosRevela = $$("[data-revela], [data-letras]");
  if (reduzido || !("IntersectionObserver" in window)) alvosRevela.forEach((el) => el.classList.add("visto"));
  else {
    const obs = new IntersectionObserver((entradas) => {
      entradas.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("visto"); obs.unobserve(e.target); } });
    }, { threshold: 0.25, rootMargin: "0px 0px -8% 0px" });
    alvosRevela.forEach((el) => obs.observe(el));
  }

  /* ---------- 3. trocador de variante ---------- */
  const topo = $("#topo");
  const botoesVariante = $$(".trocador button");
  let automatico = null;

  function trocarVariante(v) {
    if (!topo || topo.dataset.variante === v) return;
    const anterior = topo.dataset.variante;
    $$(`.viajante .produto[data-v="${anterior}"]`).forEach((el) => {
      el.classList.add("saindo");
      setTimeout(() => el.classList.remove("saindo"), 760);
    });
    topo.dataset.variante = v;
    // tudo que tem data-v na página acompanha: produto que viaja, paradas, flutuantes e textos
    $$("[data-v]").forEach((el) => { if (!el.matches(".trocador button")) el.classList.toggle("ativo", el.dataset.v === v); });
    botoesVariante.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.v === v)));
    const botao = botoesVariante.find((b) => b.dataset.v === v);
    if (botao?.dataset.cor) raiz.style.setProperty("--mundo", botao.dataset.cor);
    if (botao?.dataset.corLuz) raiz.style.setProperty("--mundo-luz", botao.dataset.corLuz);
    const doShake = $(`.sabores button[data-sabor="${v}"]`);
    if (doShake) doShake.click();
  }
  function pararAutomatico() { clearInterval(automatico); automatico = null; }
  botoesVariante.forEach((b) => b.addEventListener("click", () => { pararAutomatico(); trocarVariante(b.dataset.v); }));
  if (!reduzido && botoesVariante.length > 1) {
    setTimeout(() => {
      automatico = setInterval(() => {
        if (scrollY > 60 || document.hidden) return; // só troca sozinho enquanto a pessoa está no topo
        const ordem = botoesVariante.map((b) => b.dataset.v);
        trocarVariante(ordem[(ordem.indexOf(topo.dataset.variante) + 1) % ordem.length]);
      }, 4200);
    }, 2400);
  }

  // os flutuantes acompanham o ponteiro de leve
  if (topo && !reduzido && matchMedia("(pointer: fine)").matches) {
    topo.addEventListener("pointermove", (e) => {
      const r = topo.getBoundingClientRect();
      topo.style.setProperty("--mx", (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3));
      topo.style.setProperty("--my", (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(3));
    }, { passive: true });
  }

  /* ---------- 4. o produto que viaja com a rolagem ----------
   * Paradas: a .vaga do topo e cada [data-parada], na ordem da página.
   * Medimos tudo em coordenadas do DOCUMENTO (offsetTop/offsetLeft), que não
   * mudam quando o produto se mexe. Medir com getBoundingClientRect durante a
   * animação dá números errados, porque inclui as transformações.
   * Ao chegar na última parada, o produto passa o bastão: some, e a imagem da
   * própria parada aparece no mesmo lugar (classe .chegou).
   * No celular o produto não viaja: cada seção mostra o seu, já no lugar. */
  const viajante = $("#viajante");
  const vaga = $("#vaga");
  const paradas = $$("[data-parada]");
  const telaGrande = matchMedia("(min-width: 761px)");
  let medir = () => {};

  if (viajante && vaga && paradas.length && !reduzido) {
    const INCLINA = -15; // graus de inclinação no meio do caminho (alterna o lado a cada trecho)
    const posicao = (el) => {
      let x = 0, y = 0, n = el;
      while (n) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
      return { cx: x + el.offsetWidth / 2, by: y + el.offsetHeight, w: el.offsetWidth, h: el.offsetHeight };
    };
    let pontos = null;

    const mover = () => {
      if (!pontos) return;
      const y = scrollY;
      const ultimo = pontos.length - 1;
      let k = 0;
      while (k < ultimo && y > pontos[k + 1].rolagem) k++;
      const chegou = k === ultimo;
      paradas.forEach((p, i) => p.classList.toggle("chegou", chegou && i === ultimo - 1));
      viajante.style.opacity = chegou ? "0" : "1";
      if (chegou) return;
      const a = pontos[k], b = pontos[k + 1];
      const t = faixa(y, a.rolagem, b.rolagem), s = suave(t);
      const cx = mix(a.cx, b.cx, s), by = mix(a.by, b.by, t), w = mix(a.w, b.w, s);
      const giro = Math.sin(t * Math.PI) * INCLINA * (k % 2 ? -1 : 1);
      const o = pontos[0];
      viajante.style.transform = `translate(${(cx - o.cx).toFixed(1)}px, ${(by - o.by).toFixed(1)}px) rotate(${giro.toFixed(2)}deg) scale(${(w / o.w).toFixed(4)})`;
    };

    medir = () => {
      if (!telaGrande.matches) { // celular: desliga a viagem
        medirVoo(null);
        raiz.classList.remove("viagem");
        viajante.style.transform = ""; viajante.style.opacity = "";
        paradas.forEach((p) => p.classList.remove("chegou"));
        pontos = null;
        return;
      }
      raiz.classList.add("viagem");
      const lista = [vaga, ...paradas].map(posicao);
      // em que rolagem cada parada fica no centro da tela (a vaga do topo é a rolagem 0)
      lista.forEach((p, i) => {
        p.rolagem = i === 0 ? 0 : Math.max(lista[i - 1].rolagem + 120, p.by - p.h / 2 - innerHeight / 2);
      });
      pontos = lista;
      mover();
      medirVoo(lista[lista.length - 1]);
    };

    /* ----- pico: os potes saem de trás do líder e pousam cada um no seu cartão ----- */
    const voo = $("#voo"), linha = $("#linha"), parada = paradas[0];
    const fichas = $$(".cartao", linha).map((cartao) => ({
      cartao, sabor: cartao.dataset.sabor, caixa: $(".cartao-produto", cartao), img: $(`img[data-sabor="${cartao.dataset.sabor}"]`, voo),
    }));
    const larga = matchMedia("(min-width: 1100px)");
    let trecho = null;
    const limparVoo = () => {
      voo.classList.remove("ativo"); linha.classList.remove("voando"); parada.classList.remove("saiu");
    };
    function medirVoo(origem) {
      trecho = null;
      if (!origem || !larga.matches) { limparVoo(); return; }
      // .cartao-produto pode estar transformado (entrada/hover): medimos a caixa sem transformação
      const alvos = fichas.map((f) => posicao(f.caixa));
      const ini = origem.rolagem;
      const fim = Math.max(ini + 350, alvos[0].by - alvos[0].h / 2 - innerHeight * 0.56);
      trecho = { ini, fim, origem, alvos };
      voar();
    }
    function voar() {
      if (!trecho) return;
      const { ini, fim, origem, alvos } = trecho;
      const y = scrollY, u = faixa(y, ini, fim);
      const noMeio = y > ini && u < 1;
      voo.classList.toggle("ativo", noMeio);
      parada.classList.toggle("saiu", y > ini);
      linha.classList.toggle("voando", u < 1);
      if (!noMeio) return;
      const lider = fichas.findIndex((f) => f.sabor === topo.dataset.variante);
      // o líder fica parado na tela enquanto a página passa
      const ox = origem.cx, oy = origem.by - ini;
      fichas.forEach((f, i) => {
        const a = alvos[i];
        const ehLider = i === lider;
        const k = ehLider ? 0 : Math.abs(i - lider);
        const sai = ehLider ? 0.45 : 0.3 + 0.035 * k;
        const chega = ehLider ? 0.85 : 0.76 + 0.035 * k;
        const t = suave(faixa(u, sai, Math.min(1, chega)));
        const w = mix(ehLider ? origem.w : origem.w * 0.82, a.w, t);
        const h = w / a.w * a.h;
        const cx = mix(ox, a.cx, t), by = mix(oy, a.by - y, t) - Math.sin(t * Math.PI) * 70;
        // a imagem tem o tamanho de partida e só encolhe: a sombra não vira um borrão ao ampliar
        const base = origem.w;
        f.img.style.width = base + "px";
        f.img.style.height = (base / a.w * a.h) + "px";
        f.img.style.zIndex = ehLider ? "10" : String(9 - k);
        f.img.style.opacity = ehLider || u > sai ? "1" : "0";
        f.img.style.transform = `translate(${(cx - w / 2).toFixed(1)}px, ${(by - h).toFixed(1)}px) scale(${(w / base).toFixed(4)}) rotate(${(Math.sin(t * Math.PI) * (i - lider) * 3).toFixed(2)}deg)`;
        f.cartao.style.setProperty("--chegou", faixa(t, 0.6, 1).toFixed(3));
      });
    }
    addEventListener("scroll", () => requestAnimationFrame(voar), { passive: true });

    let pedido = false;
    addEventListener("scroll", () => {
      if (pedido) return;
      pedido = true;
      requestAnimationFrame(() => { pedido = false; mover(); });
    }, { passive: true });
    addEventListener("resize", () => medir());
    addEventListener("load", () => medir());
    if (document.fonts?.ready) document.fonts.ready.then(() => medir());
    // imagens que carregam depois podem mexer na altura da página: mede de novo
    $$("img").forEach((img) => { if (!img.complete) img.addEventListener("load", () => medir(), { once: true }); });
    medir();
  }

  /* ---------- 5. cartões: o produto salta quando o cartão aparece ---------- */
  const cartoes = $$(".cartao");
  if (reduzido || !("IntersectionObserver" in window)) cartoes.forEach((c) => c.classList.add("chegou"));
  else {
    const obsCartao = new IntersectionObserver((entradas) => {
      entradas.forEach((e) => {
        if (!e.isIntersecting) return;
        const atraso = cartoes.indexOf(e.target) % 4 * 110;
        setTimeout(() => e.target.classList.add("chegou"), atraso);
        obsCartao.unobserve(e.target);
      });
    }, { threshold: 0.35 });
    cartoes.forEach((c) => obsCartao.observe(c));
  }

  /* ---------- 6. seleção e fecho ---------- */
  const selecao = new Set();
  const conta = $("#conta-selecao");
  const menuSelecao = $(".menu-selecao");
  const fechoSelecao = $("#fecho-selecao");
  function atualizarSelecao() {
    if (conta) conta.textContent = selecao.size;
    if (menuSelecao) {
      menuSelecao.classList.toggle("tem", selecao.size > 0);
      menuSelecao.classList.add("pulo");
      setTimeout(() => menuSelecao.classList.remove("pulo"), 300);
    }
    if (fechoSelecao) {
      fechoSelecao.textContent = selecao.size
        ? "Sua seleção: " + [...selecao].join(", ") + "."
        : "Sua seleção está vazia. Toque no + de um produto pra guardar.";
    }
  }
  $$(".mais").forEach((b) => b.addEventListener("click", () => {
    const item = b.dataset.item;
    const entrou = !selecao.has(item);
    entrou ? selecao.add(item) : selecao.delete(item);
    b.setAttribute("aria-pressed", String(entrou));
    b.setAttribute("aria-label", (entrou ? "Tirar " : "Pôr ") + item + (entrou ? " da seleção" : " na seleção"));
    atualizarSelecao();
    avisar(entrou ? item + " entrou na sua seleção" : item + " saiu da seleção");
  }));
  $("#copiar-selecao")?.addEventListener("click", async () => {
    if (!selecao.size) { avisar("Sua seleção ainda está vazia"); return; }
    const texto = "Minha seleção: " + [...selecao].join(", ");
    try { await navigator.clipboard.writeText(texto); avisar("Seleção copiada. É só colar nas suas notas."); }
    catch { avisar(texto); }
  });

  /* ---------- 7. monte seu shake ---------- */
  const monteProduto = $("#monte-produto");
  const escolha = { sabor: "chocolate", nome: "Chocolate", g: "21", bebida: "água" };
  function bater() {
    if (reduzido || !monteProduto) return;
    monteProduto.classList.remove("batendo");
    void monteProduto.offsetWidth;
    monteProduto.classList.add("batendo");
  }
  function escrever() {
    $("#monte-texto").textContent = "30 g de " + escolha.nome + " + 200 ml de " + escolha.bebida;
    $("#monte-g").textContent = escolha.g + " g de proteína do whey.";
  }
  function escolherSabor(b, animar) {
    Object.assign(escolha, { sabor: b.dataset.sabor, nome: b.dataset.nome, g: b.dataset.g });
    $$(".sabores button").forEach((o) => o.setAttribute("aria-pressed", String(o === b)));
    $("#monte-pote").src = "img/pote-" + escolha.sabor + ".webp";
    $("#liquido").style.fill = b.dataset.tom;
    escrever();
    if (animar) bater();
  }
  $$(".sabores button").forEach((b) => b.addEventListener("click", () => escolherSabor(b, true)));
  $$(".bebidas button").forEach((b) => b.addEventListener("click", () => {
    escolha.bebida = b.dataset.bebida;
    $$(".bebidas button").forEach((o) => o.setAttribute("aria-pressed", String(o === b)));
    $("#agua").style.fill = b.dataset.corBebida;
    escrever();
    bater();
  }));
  $("#monte-bater")?.addEventListener("click", bater);
  $("#monte-guardar")?.addEventListener("click", () => {
    const item = escolha.nome + " com " + escolha.bebida;
    selecao.add(item);
    atualizarSelecao();
    avisar("Guardado: " + item);
  });
  // o shake bate sozinho na primeira vez que aparece
  if (monteProduto && "IntersectionObserver" in window) {
    const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { bater(); o.disconnect(); } }, { threshold: 0.5 });
    o.observe(monteProduto);
  }

  /* ---------- 8. cena presa curta: a lista acende ----------
   * <section data-presa data-telas="2.6" data-etapas="4"> com um .palco dentro.
   * O palco fica preso enquanto a seção passa. O produto continua em cena
   * (nada de cena presa onde só um vídeo muda). Use no máximo UMA por site. */
  if (!reduzido) {
    $$("[data-presa]").forEach((secao) => {
      const etapas = parseInt(secao.dataset.etapas || "0", 10);
      const itens = $$(".acende li", secao);
      secao.style.setProperty("--telas", secao.dataset.telas || "2.6");
      secao.setAttribute("data-etapa", "0");
      const atualizar = () => {
        const r = secao.getBoundingClientRect();
        const percurso = secao.offsetHeight - innerHeight;
        const prog = percurso > 0 ? limitar(-r.top / percurso, 0, 1) : 1;
        secao.style.setProperty("--progresso", prog.toFixed(4));
        const etapa = etapas ? limitar(Math.floor(prog * etapas + 0.35), 0, etapas) : 0;
        if (secao.dataset.etapa !== String(etapa)) {
          secao.dataset.etapa = String(etapa);
          itens.forEach((li, i) => li.classList.toggle("acesa", i < etapa));
        }
      };
      addEventListener("scroll", () => requestAnimationFrame(atualizar), { passive: true });
      addEventListener("resize", atualizar);
      atualizar();
    });
    medir(); // a cena presa mudou a altura da página
  }
})();
