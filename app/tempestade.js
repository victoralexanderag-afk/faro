// Zeus — tempestade em canvas: céu, cidade em perspectiva e raios que caem nos alvos.
(function () {
  "use strict";
  const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;

  function Tempestade(canvas, opc) {
    opc = opc || {};
    const ctx = canvas.getContext("2d");
    let W = 0, H = 0, dpr = 1, vivo = true, ultimo = 0, flash = 0, proxAmbiente = 1200;
    const raios = [], alvos = [], nuvens = [];
    // brasas subindo, como de uma forja
    const brasas = Array.from({ length: calmo ? 0 : (opc.soCeu ? 26 : 90) }, () => ({ x: Math.random(), y: Math.random(), v: 0.00004 + Math.random() * 0.00009, f: Math.random() * 6.28, t: 0.6 + Math.random() * 1.6 }));

    function medir() {
      const r = canvas.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = Math.max(1, r.width); H = Math.max(1, r.height);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!nuvens.length) for (let i = 0; i < 7; i++) nuvens.push({ x: Math.random(), y: Math.random() * 0.22, r: 0.18 + Math.random() * 0.22, v: (Math.random() - 0.5) * 0.00002 });
    }
    const ro = new ResizeObserver(medir); ro.observe(canvas); medir();

    // horizonte e chão (cidade vista de cima, em perspectiva)
    let hz = opc.subida ? 1.08 : (opc.horizonte || 0.42), hzInicio = 0;
    const horiz = () => H * hz;
    function chao(px, py) { // px,py em 0..1 -> ponto na tela
      const h = horiz(), y = h + (H - h) * Math.pow(py, 1.35);
      const largura = 0.35 + 0.65 * Math.pow(py, 1.35);
      return { x: W / 2 + (px - 0.5) * W * 1.25 * largura, y };
    }

    function caminho(x0, y0, x1, y1, desvio, nivel) {
      if (nivel === 0) return [[x0, y0], [x1, y1]];
      const mx = (x0 + x1) / 2 + (Math.random() - 0.5) * desvio, my = (y0 + y1) / 2 + (Math.random() - 0.5) * desvio * 0.25;
      return caminho(x0, y0, mx, my, desvio / 2, nivel - 1).concat(caminho(mx, my, x1, y1, desvio / 2, nivel - 1).slice(1));
    }

    function criarRaio(x, y, forca) {
      const x0 = x + (Math.random() - 0.5) * W * (forca >= 3 ? 0.04 : 0.25), y0 = -10;
      const tronco = caminho(x0, y0, x, y, Math.max(60, W * 0.12), 7);
      const galhos = [];
      for (let i = 0; i < 3 + forca * 3; i++) {
        const p = tronco[Math.floor(Math.random() * tronco.length * 0.7)];
        const a = (Math.random() - 0.5) * 1.6 + Math.PI / 2, d = 40 + Math.random() * 120;
        galhos.push(caminho(p[0], p[1], p[0] + Math.cos(a) * d, p[1] + Math.sin(a) * d, 30, 4));
      }
      raios.push({ tronco, galhos, vida: forca >= 3 ? 1.8 : 1, forca });
      flash = Math.max(flash, forca >= 3 ? 1.6 : 0.25 + forca * 0.35);
    }

    function desenharLinha(pts, larg, cor) {
      ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.lineWidth = larg; ctx.strokeStyle = cor; ctx.stroke();
    }

    function quadro(t) {
      if (!vivo) return;
      const dt = Math.min(64, t - (ultimo || t)); ultimo = t;
      if (opc.subida && t > (opc.subida.atraso || 0)) {
        if (!hzInicio) hzInicio = t;
        const k = Math.min(1, (t - hzInicio) / (opc.subida.duracao || 1600)), e = 1 - Math.pow(1 - k, 3);
        hz = 1.08 + ((opc.horizonte || 0.42) - 1.08) * e;
        if (k >= 1) opc.subida = null;
      }
      // céu
      const g = ctx.createLinearGradient(0, 0, 0, H);
      if (opc.soCeu) { g.addColorStop(0, "rgba(10,7,6,0)"); g.addColorStop(1, "rgba(10,7,6,0)"); }
      else { const h = Math.min(0.99, hz); g.addColorStop(0, "#070504"); g.addColorStop(h - 0.01, "#3a160a"); g.addColorStop(h, "#1a0c07"); g.addColorStop(1, "#0a0706"); }
      ctx.clearRect(0, 0, W, H); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      // nuvens
      for (const n of nuvens) {
        n.x = (n.x + n.v * dt + 1.4) % 1.4 - 0.2;
        const rg = ctx.createRadialGradient(n.x * W, n.y * H, 0, n.x * W, n.y * H, n.r * W);
        rg.addColorStop(0, `rgba(170,80,35,${(opc.soCeu ? 0.05 : 0.12) + flash * 0.5})`); rg.addColorStop(1, "rgba(170,80,35,0)");
        ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
      }
      // cidade: grade em perspectiva
      if (!opc.soCeu) {
      ctx.lineWidth = 1;
      ctx.strokeStyle = `rgba(255,122,26,${0.08 + flash * 0.35})`;
      ctx.beginPath();
      for (let i = 0; i <= 14; i++) { const a = chao(i / 14, 0), b = chao(i / 14, 1); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); }
      for (let j = 0; j <= 10; j++) { const a = chao(0, j / 10), b = chao(1, j / 10); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); }
      ctx.stroke();
      }
      // alvos já atingidos (rótulos só onde cabem, sem encavalar)
      const caixas = [];
      for (const a of alvos) {
        const p = chao(a.px, a.py), r = 3 + a.forca * 3;
        a.idade += dt;
        const pulso = calmo ? 0 : Math.sin(a.idade / 380) * 0.5 + 0.5;
        ctx.fillStyle = a.cor; ctx.globalAlpha = 0.18 + pulso * 0.15;
        ctx.beginPath(); ctx.arc(p.x, p.y, r * 3.2, 0, 7); ctx.fill();
        ctx.globalAlpha = 1; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7); ctx.fill();
        if (a.nome && a.forca >= 2 && !opc.semRotulos) {
          ctx.font = "600 12px IS, system-ui, sans-serif";
          const txt = a.nome.slice(0, 34), w = ctx.measureText(txt).width, bx = p.x + r + 6, by = p.y - 9;
          const livre = bx + w < W - 8 && !caixas.some((c) => bx < c[0] + c[2] + 6 && bx + w + 6 > c[0] && by < c[1] + 20 && by + 20 > c[1]);
          if (livre) { caixas.push([bx, by, w]); ctx.fillStyle = "rgba(255,255,255,.9)"; ctx.fillText(txt, bx, p.y + 4); }
        }
      }
      // brasas
      ctx.globalCompositeOperation = "lighter";
      for (const b of brasas) {
        b.y -= b.v * dt; b.x += Math.sin(t / 900 + b.f) * 0.00012 * dt;
        if (b.y < -0.02) { b.y = 1.02; b.x = Math.random(); }
        const brilho = 0.45 + 0.55 * Math.sin(t / 180 + b.f * 3);
        ctx.fillStyle = `rgba(255,${120 + Math.round(60 * brilho)},40,${0.5 * brilho + 0.15})`;
        ctx.fillRect(b.x * W, b.y * H, b.t, b.t);
        ctx.fillStyle = `rgba(255,110,30,${0.06 * brilho})`; ctx.fillRect(b.x * W - 3, b.y * H - 3, 6 + b.t, 6 + b.t);
      }
      ctx.globalCompositeOperation = "source-over";
      // raios
      ctx.lineCap = "round"; ctx.lineJoin = "round";
      for (let i = raios.length - 1; i >= 0; i--) {
        const r = raios[i]; r.vida -= dt / 420;
        if (r.vida <= 0) { raios.splice(i, 1); continue; }
        const a = Math.max(0, r.vida);
        ctx.shadowColor = "#ff8a3c"; ctx.shadowBlur = 20;
        desenharLinha(r.tronco, (6 + r.forca * 5) * a, `rgba(255,140,60,${0.4 * a})`);
        ctx.shadowBlur = 0;
        desenharLinha(r.tronco, (2.2 + r.forca * 1.4) * a + 0.5, `rgba(255,250,225,${a})`);
        for (const gl of r.galhos) desenharLinha(gl, 1 * a, `rgba(255,220,180,${0.7 * a})`);
      }
      // clarão
      if (flash > 0) { ctx.fillStyle = `rgba(255,214,170,${flash > 1 ? Math.min(0.85, flash - 0.6) : flash * (opc.soCeu ? 0.1 : 0.2)})`; ctx.fillRect(0, 0, W, H); flash = Math.max(0, flash - dt / 380); }
      // raios de ambiente
      if (opc.ambiente && !calmo) {
        proxAmbiente -= dt;
        if (proxAmbiente <= 0) { const p = chao(Math.random(), 0.2 + Math.random() * 0.7); criarRaio(p.x, p.y, 0); proxAmbiente = (opc.soCeu ? 5000 : 2600) + Math.random() * (opc.soCeu ? 9000 : 4200); }
      }
      requestAnimationFrame(quadro);
    }
    requestAnimationFrame(quadro);

    const CORES = { quente: "#ff7a1a", morna: "#9fc9d9", fria: "#5b4f45" };
    return {
      // cai um raio em um ponto do chão (px,py em 0..1); tipo = quente|morna|fria
      atingir(px, py, tipo, nome) {
        const forca = tipo === "quente" ? 2 : tipo === "morna" ? 1 : 0;
        const p = chao(px, py);
        if (!calmo) criarRaio(p.x, p.y, forca);
        alvos.push({ px, py, forca, cor: CORES[tipo] || CORES.fria, nome, idade: 0 });
      },
      // golpe direto em um ponto da tela (fx,fy em 0..1), o mais forte de todos
      golpe(fx, fy) { if (!calmo) criarRaio(W * fx, H * fy, 3); else flash = 0.6; },
      pular() { opc.subida = null; hz = opc.horizonte || 0.42; },
      acalmar() { opc.ambiente = false; },
      parar() { vivo = false; ro.disconnect(); },
    };
  }
  window.Tempestade = Tempestade;
})();
