/* Whey caindo no pote, controlado pela rolagem (cena "Por dentro").
   Tudo é função do progresso: descendo o pó cai, subindo ele volta.
   No começo e no fim o desenho é exatamente a foto do pote. */
(() => {
  "use strict";
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const secao = document.querySelector("#destaque");
  const palco = secao?.querySelector(".palco");
  const caixa = secao?.querySelector(".destaque-produto");
  const foto = caixa?.querySelector("img");
  if (!palco || !foto) return;

  const tela = document.createElement("canvas");
  tela.className = "whey-tela";
  tela.setAttribute("aria-hidden", "true");
  const c = tela.getContext("2d");

  // medidas dentro da foto (1000 x 1320): onde a tampa termina e a boca do pote
  const CORTE = 160, BOCA = { x: 500, y: CORTE, rx: 272, ry: 36 };
  const faixa = (v, a, b) => Math.min(1, Math.max(0, (v - a) / (b - a)));
  const suave = (t) => t * t * (3 - 2 * t);
  // sorteio fixo: o mesmo progresso desenha sempre a mesma imagem
  let semente = 7;
  const sorte = () => (semente = (semente * 16807) % 2147483647) / 2147483647;
  const graos = Array.from({ length: 520 }, () => ({ fase: sorte(), lado: sorte() + sorte() - 1, r: 2 + sorte() * sorte() * 9, tom: sorte() }));
  const nuvem = Array.from({ length: 70 }, () => ({ a: sorte() * 2 - 1, alt: sorte(), r: 10 + sorte() * 34, fase: sorte() }));
  const TONS = ["#5a2d14", "#7a4322", "#96582f", "#b4774a"];

  let L = 0, A = 0, pote = null, anterior = -1, pedido = false;

  function medir() {
    const p = palco.getBoundingClientRect(), r = caixa.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, 2);
    L = p.width; A = p.height;
    tela.width = Math.round(L * dpr); tela.height = Math.round(A * dpr);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const k = Math.min(r.width / 1000, r.height / 1320);
    pote = { x: r.left - p.left + (r.width - 1000 * k) / 2, y: r.top - p.top + (r.height - 1320 * k), k };
    anterior = -1;
    desenhar();
  }

  function progresso() {
    const r = secao.getBoundingClientRect(), percurso = secao.offsetHeight - innerHeight;
    return percurso > 0 ? faixa(-r.top, 0, percurso) : 0;
  }

  function desenhar() {
    pedido = false;
    const t = progresso();
    if (!pote || Math.abs(t - anterior) < 0.0005) return;
    anterior = t;
    c.clearRect(0, 0, L, A);
    const { x, y, k } = pote;
    const X = (v) => x + v * k, Y = (v) => y + v * k;
    const aberta = suave(faixa(t, 0.04, 0.18)) * (1 - suave(faixa(t, 0.82, 0.96)));

    // corpo do pote
    c.drawImage(foto, 0, CORTE, 1000, 1320 - CORTE, X(0), Y(CORTE), 1000 * k, (1320 - CORTE) * k);

    // boca aberta, com o pó subindo lá dentro
    if (aberta > 0) {
      c.save();
      c.globalAlpha = Math.min(1, aberta * 3);
      const boca = (folga) => { c.beginPath(); c.ellipse(X(BOCA.x), Y(BOCA.y), (BOCA.rx - folga) * k, (BOCA.ry - folga * 0.3) * k, 0, 0, Math.PI * 2); };
      boca(0); c.fillStyle = "#2b2b30"; c.fill();
      boca(20); c.fillStyle = "#060607"; c.fill();
      boca(20); c.clip();
      const cheio = suave(faixa(t, 0.26, 0.78));
      c.fillStyle = "#6b3a1d";
      c.beginPath(); c.ellipse(X(BOCA.x), Y(BOCA.y + 62 - cheio * 52), 250 * k * (0.5 + cheio * 0.5), 34 * k, 0, 0, Math.PI * 2); c.fill();
      c.restore();
    }

    // jorro de pó: a ponta desce no começo, o rabo some no fim
    const ponta = faixa(t, 0.18, 0.3), rabo = faixa(t, 0.68, 0.8);
    if (ponta > 0 && rabo < 1) {
      const fundo = Y(BOCA.y + 14);
      const de = fundo * rabo * rabo, ate = fundo * ponta * ponta;
      c.save();
      // o pó some ao passar pela borda da boca
      c.beginPath();
      c.rect(0, 0, L, Y(BOCA.y));
      c.ellipse(X(BOCA.x), Y(BOCA.y), (BOCA.rx - 20) * k, (BOCA.ry - 6) * k, 0, 0, Math.PI);
      c.clip();
      const meio = X(BOCA.x), topo = 58 * k, base = 34 * k;
      const miolo = c.createLinearGradient(meio - topo, 0, meio + topo, 0);
      miolo.addColorStop(0, "#5a2d14"); miolo.addColorStop(0.45, "#a2643a"); miolo.addColorStop(1, "#5a2d14");
      c.fillStyle = miolo;
      c.globalAlpha = 0.9;
      c.beginPath();
      c.moveTo(meio - topo, de);
      for (let i = 0; i <= 14; i++) { const yy = de + (ate - de) * i / 14; c.lineTo(meio + (topo + (base - topo) * (yy / fundo)) + Math.sin(i * 1.7 + t * 90) * 6 * k, yy); }
      for (let i = 14; i >= 0; i--) { const yy = de + (ate - de) * i / 14; c.lineTo(meio - (topo + (base - topo) * (yy / fundo)) + Math.sin(i * 2.3 - t * 70) * 6 * k, yy); }
      c.closePath(); c.fill();
      c.globalAlpha = 1;
      for (const g of graos) {
        const q = (g.fase + t * 9) % 1, yy = q * q * fundo;
        if (yy < de || yy > ate) continue;
        c.fillStyle = TONS[(g.tom * TONS.length) | 0];
        c.beginPath(); c.arc(meio + g.lado * (105 - 45 * q) * k, yy, g.r * k, 0, Math.PI * 2); c.fill();
      }
      c.restore();
    }

    // poeira na boca, que assenta antes de a tampa voltar
    const poeira = faixa(t, 0.27, 0.4) * (1 - faixa(t, 0.74, 0.86));
    if (poeira > 0) {
      for (const n of nuvem) {
        const q = (n.fase + t * 4) % 1;
        const px = X(BOCA.x + n.a * (90 + q * 300)), py = Y(BOCA.y - 6 - n.alt * 90 * Math.sin(q * Math.PI));
        const raio = n.r * k * (0.6 + q);
        const g = c.createRadialGradient(px, py, 0, px, py, raio);
        g.addColorStop(0, `rgba(180,119,74,${0.5 * poeira * (1 - q)})`); g.addColorStop(1, "rgba(180,119,74,0)");
        c.fillStyle = g; c.fillRect(px - raio, py - raio, raio * 2, raio * 2);
      }
    }

    // tampa: sobe, vai para o lado e volta
    c.save();
    c.translate(X(500) + aberta * 390 * k, Y(CORTE / 2) - aberta * 150 * k);
    c.rotate(aberta * 0.42);
    c.drawImage(foto, 0, 0, 1000, CORTE, -500 * k, -(CORTE / 2) * k, 1000 * k, CORTE * k);
    c.restore();
  }

  const iniciar = () => {
    palco.append(tela);
    secao.classList.add("com-whey");
    medir();
    addEventListener("scroll", () => { if (!pedido) { pedido = true; requestAnimationFrame(desenhar); } }, { passive: true });
    addEventListener("resize", medir);
    addEventListener("load", medir);
    document.fonts?.ready.then(medir);
    new ResizeObserver(medir).observe(palco);
  };
  if (foto.complete && foto.naturalWidth) iniciar();
  else foto.addEventListener("load", iniciar, { once: true });
})();
