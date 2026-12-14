/* Giro leve do pote do topo quando a página abre (uns 25 graus para a esquerda e volta).
   O corpo do pote é tratado como um cilindro: cada coluna do rótulo desliza pela curva,
   e a lateral que aparece vem da foto do verso. No começo e no fim é a própria foto. */
(() => {
  "use strict";
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const foto = document.querySelector('.viajante .produto[data-v="chocolate"]');
  if (!foto) return;

  const L = 1000, A = 1320, CX = 500, R = 353, CORPO = 166, CURVA = 26, PASSO = 2;
  const GIRO = 25 * Math.PI / 180, DURA = 2400, ESPERA = 1600, MEIA = Math.PI / 2;
  const carregar = (src) => new Promise((ok, erro) => { const i = new Image(); i.onload = () => ok(i); i.onerror = erro; i.src = src; });

  Promise.all([carregar("img/pote-chocolate.webp"), carregar("img/pote-chocolate-verso.webp")]).then(([frente, verso]) => {
    setTimeout(() => {
      if (scrollY > 40 || !foto.classList.contains("ativo")) return;
      const tela = document.createElement("canvas");
      tela.width = L; tela.height = A;
      tela.className = "giro-tela";
      tela.setAttribute("aria-hidden", "true");
      const c = tela.getContext("2d");
      foto.parentElement.append(tela);

      function desenhar(giro) {
        c.clearRect(0, 0, L, A);
        c.drawImage(frente, 0, 0);
        for (let x = CX - R; x < CX + R; x += PASSO) {
          const a = Math.asin((x + PASSO / 2 - CX) / R);
          let origem = a + giro, imagem = frente;
          if (origem > MEIA) { origem -= Math.PI; imagem = verso; }
          // evita a beirada das fotos (tem um filete branco do rótulo); entra aos poucos para não pular
          const sx = CX + (R - 18 * Math.min(1, giro / GIRO * 3)) * Math.sin(origem);
          const largura = Math.max(1, PASSO * Math.cos(origem) / Math.max(0.12, Math.cos(a)));
          const dy = CURVA * (Math.cos(a) - Math.abs(Math.cos(origem)));
          c.drawImage(imagem, sx - largura / 2, CORPO, largura, A - CORPO, x, CORPO + dy, PASSO + 0.6, A - CORPO);
        }
        // o contorno continua sendo o da foto
        c.globalCompositeOperation = "destination-in";
        c.drawImage(frente, 0, 0);
        c.globalCompositeOperation = "source-over";
      }

      const fim = () => {
        foto.style.visibility = "";
        tela.remove();
        removeEventListener("scroll", aoRolar);
      };
      let parar = false;
      const aoRolar = () => { if (scrollY > 40) { parar = true; fim(); } };
      addEventListener("scroll", aoRolar, { passive: true });

      let inicio = null;
      function quadro(agora) {
        if (parar) return;
        if (!foto.classList.contains("ativo")) return fim();
        inicio ??= agora;
        const t = Math.min(1, (agora - inicio) / DURA);
        const suave = t * t * (3 - 2 * t);
        desenhar(GIRO * Math.sin(Math.PI * suave));
        foto.style.visibility = "hidden";
        if (t < 1) requestAnimationFrame(quadro);
        else fim();
      }
      requestAnimationFrame(quadro);
    }, ESPERA);
  }).catch(() => {});
})();
