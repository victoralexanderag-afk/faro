// Zeus — app. Vanilla JS, rotas por hash.
(function () {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const raiz = $("#raiz");
  const M = window.Msg;
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const reais = (n) => "R$ " + Math.round(+n || 0).toLocaleString("pt-BR");
  const nota = (n) => (n == null ? "" : String((+n).toFixed(1)).replace(".", ","));

  const ETAPAS = [
    ["nova", "Novas"], ["contatada", "Contatadas"], ["reuniao", "Reunião"], ["proposta", "Proposta"], ["ganha", "Fechadas"], ["perdida", "Perdidas"],
  ];
  const ETAPA_NOME = { nova: "Nova", contatada: "Contatada", reuniao: "Reunião", proposta: "Proposta", ganha: "Fechada", perdida: "Perdida" };
  const NICHOS = ["Clínica médica e diagnósticos", "Clínica odontológica", "Clínica de estética", "Salão de beleza", "Barbearia", "Pet shop e banho e tosa",
    "Clínica veterinária", "Academia", "Fisioterapia", "Psicólogo", "Nutricionista", "Advocacia", "Contabilidade", "Imobiliária", "Restaurante",
    "Hamburgueria", "Pizzaria", "Oficina mecânica", "Escola e curso", "Loja de roupas", "Ótica", "Farmácia", "Construtora", "Hotel e pousada"];
  const UFS = "AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO".split(" ");

  const I = {
    leads: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 12 L12 3"/><circle cx="16" cy="15" r="1.6" fill="currentColor"/></svg>',
    rotina: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M13 2 4 14h7l-1 8 9-12h-7z"/></svg>',
    funil: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="4" width="5" height="16" rx="1.5"/><rect x="10" y="4" width="5" height="11" rx="1.5"/><rect x="17" y="4" width="4" height="7" rx="1.5"/></svg>',
    varreduras: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 21s-7-6.2-7-12a7 7 0 1 1 14 0c0 5.8-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/></svg>',
    ajustes: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/></svg>',
    zap: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.3-.5 0-1 .2-3.3-.7-2.8-1.1-4.6-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .5l-.4.6-.4.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l2 1c.3.1.5.2.5.3.1.2.1.7-.1 1.3z"/></svg>',
    lupa: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    mais: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    copia: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h8"/></svg>',
    gira: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/></svg>',
    raio: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M13.5 2 5 13.5h5.5L9 22l9-12.5h-5.6z"/></svg>',
    lista: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></svg>',
  };
  const ZRAIO = '<svg viewBox="6 6 52 52" aria-hidden="true"><defs><linearGradient id="zg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe2a8"/><stop offset=".5" stop-color="#ff7a1a"/><stop offset="1" stop-color="#b8360f"/></linearGradient></defs><path d="M6 6H58V17L37 30H49L22 47H58V58H6V47L27 34H15L39 17H6Z" fill="url(#zg)"/></svg>';
  const LOGO = `<span class="palavra" aria-label="Zeus"><img src="marca/escudo-simples.svg" alt="" width="34" height="34"><span aria-hidden="true">ZEUS</span></span>`;

  // ------------------------------------------------------------------ estado
  const E = {
    org: null, servicos: [], leads: [], varreduras: [], contatos: 0,
    f: { sit: "todos", busca: "", ordem: "quente", varredura: "", etapa: "ativas" },
    lead: null, aba: "mensagem", tom: "consultivo", variante: 0, texto: "",
    rotTom: "consultivo", rotVar: 0, poll: null,
  };

  function toast(t) {
    $(".toast")?.remove();
    const d = document.createElement("div");
    d.className = "toast"; d.setAttribute("role", "status"); d.textContent = t;
    document.body.appendChild(d);
    setTimeout(() => d.remove(), 2600);
  }

  async function tenta(fn, msg) {
    try { return await fn(); } catch (e) { console.error(e); toast(e.message || msg || "Algo deu errado."); throw e; }
  }

  async function carregar() {
    const [org, servicos, leads, varreduras, contatos, cacadas, previas, uso] = await Promise.all([
      API.org(), API.servicos(), API.leads(), API.varreduras(), API.contatosHoje(),
      API.cacadas().catch(() => []), API.previas().catch(() => []), API.usoHoje().catch(() => 0),
    ]);
    Object.assign(E, { org, servicos, leads, varreduras, contatos, cacadas, uso, previas: Object.fromEntries(previas.map((x) => [x.lead_id, x])) });
  }

  const tempo = (l) => M.temperatura(l.score);
  const valor = (l) => M.valorEstimado(l, E.servicos);
  // Endereço público da prévia (pasta p/ ao lado de app/)
  const linkPrevia = (pv) => {
    const base = location.href.split(/[?#]/)[0].replace(/app\/(index\.html)?$/, "");
    return `${base}p/?s=${pv.slug}${API.demo ? "&demo" : ""}`;
  };
  // Mensagem do tom escolhido + o link da prévia, quando existe
  function mensagemDe(l, tom, v) {
    const t = M.mensagem(l, tom, v, ctxMsg()), pv = E.previas?.[l.id];
    if (!pv) return t;
    const linha = `Fiz uma prévia de como poderia ficar o site de vocês: ${linkPrevia(pv)}`;
    const partes = t.split("\n\n");
    if (partes.length < 2) return `${t}\n\n${linha}`;
    partes.splice(partes.length - 1, 0, linha);
    return partes.join("\n\n");
  }
  const ctxMsg = () => ({ assinatura: E.org?.assinatura, agencia: /^minha agência$/i.test(E.org?.nome || "") ? "" : E.org?.nome, servicos: E.servicos });

  // -------------------------------------------------------------- login
  async function telaEntrada() {
    const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let jaViu = false; try { jaViu = sessionStorage.getItem("zeus-abertura") === "1"; } catch { /* sem storage */ }
    const cinema = !calmo && !jaViu;
    raiz.innerHTML = `
      <main class="entrada ${cinema ? "cinema" : ""}">
        <canvas id="ceuLogin" aria-hidden="true"></canvas>
        <section class="frase">
          <h1><span class="linha"><span>Encontre quem</span></span><span class="linha"><span>precisa de você</span></span></h1>
          <p>O Zeus varre o Google Maps, audita o site de cada empresa e te entrega a mensagem pronta pro WhatsApp.</p>
        </section>
        <form id="fEntrar" class="vidro" novalidate>
          <img class="emblema" src="marca/emblema.svg" alt="" width="132" height="132">
          <a class="marca" href="#leads"><span>${LOGO}<small>Prospecção com auditoria</small></span></a>
          <h2>Entrar</h2>
          ${API.demo ? `<p class="demo-aviso">Modo demonstração: as empresas são fictícias e tudo fica salvo só neste navegador. Entre com qualquer e-mail.</p>` : ""}
          <label class="campo"><span>E-mail</span><input class="ent" type="email" name="email" autocomplete="username" required></label>
          ${API.demo ? "" : `<label class="campo"><span>Senha</span><input class="ent" type="password" name="senha" autocomplete="current-password" required></label>`}
          <p class="erro" id="erroEntrar" aria-live="polite"></p>
          <button class="btn prin" type="submit">Entrar</button>
        </form>
        ${cinema ? `<div class="abertura" aria-hidden="true"><div class="trono"><img class="emb" src="marca/emblema.svg" alt=""><span class="eus">ZEUS</span><span class="runa">ᛉ ᛖ ᚢ ᛊ</span></div></div>
          <button class="btn fant pular" type="button">Pular abertura</button>` : ""}
      </main>`;
    E.ceu?.parar(); const estreito = innerWidth < 980;
    E.ceu = Tempestade($("#ceuLogin"), { ambiente: true, horizonte: estreito ? 0.3 : 0.55, semRotulos: true, subida: cinema ? { atraso: 1100, duracao: 1900 } : null });
    const timers = [];
    const alvosDemo = () => (innerWidth < 760 ? [[.3, .06, "quente"], [.7, .1, "morna"], [.55, .02, "quente"], [.15, .12, "fria"]]
      : [[.42, .05, "quente"], [.55, .08, "morna"], [.3, .03, "quente"], [.5, .015, "fria"], [.2, .06, "morna"]])
      .forEach(([x, y, t, n], i) => timers.push(setTimeout(() => E.ceu?.atingir(x, y, t, n), 600 + i * 900)));
    const fim = () => {
      timers.splice(0).forEach(clearTimeout);
      try { sessionStorage.setItem("zeus-abertura", "1"); } catch { /* ok */ }
      $(".entrada")?.classList.remove("cinema"); $(".entrada")?.classList.add("pronta");
      $(".abertura")?.remove(); $(".pular")?.remove(); E.ceu?.pular(); alvosDemo();
    };
    if (cinema) {
      timers.push(setTimeout(() => E.ceu?.golpe(0.5, 0.46), 950));
      timers.push(setTimeout(fim, 4300));
      $(".pular").onclick = fim;
    } else alvosDemo();
    $("#fEntrar").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const fd = new FormData(ev.target), b = ev.target.querySelector("button");
      b.disabled = true; $("#erroEntrar").textContent = "";
      try {
        await API.entrar(String(fd.get("email") || "").trim(), String(fd.get("senha") || ""));
        await iniciar();
      } catch (e) { $("#erroEntrar").textContent = e.message; b.disabled = false; }
    });
  }

  function volt(score, extra) {
    const t = M.temperatura(score), n = score >= 70 ? 3 : score >= 50 ? 2 : 1;
    return `<div class="volt ${t} ${extra || ""}" title="Voltagem ${score} de 100"><b>${score}</b><span class="pilha" aria-hidden="true">${[1, 2, 3].map((k) => `<i class="${k <= n ? "on" : ""}"></i>`).join("")}</span></div>`;
  }

  function pilhaMeta(feito, meta) {
    const n = Math.min(meta, 12);
    return `<span class="pilha" aria-hidden="true">${Array.from({ length: n }, (_, k) => `<i class="${k < Math.round(feito / meta * n) ? "on" : ""}"></i>`).join("")}</span>`;
  }

  // -------------------------------------------------------------- moldura
  const ROTAS = [["leads", "Oportunidades", "#leads"], ["rotina", "Rotina do dia", "#rotina"], ["funil", "Funil", "#funil"], ["varreduras", "Varreduras", "#varreduras"], ["ajustes", "Ajustes", "#ajustes"]];
  const CURTO = { leads: "Leads", rotina: "Rotina", funil: "Funil", varreduras: "Buscas", ajustes: "Ajustes" };

  function rotaAtual() {
    const h = location.hash.replace(/^#\/?/, "").split("?")[0];
    return ROTAS.find((r) => r[0] === h)?.[0] || "leads";
  }

  function moldura() {
    const r = rotaAtual();
    const quentesNovas = E.leads.filter((l) => l.score >= 70 && l.etapa === "nova").length;
    const meta = E.org?.meta_diaria || 5;
    const nav = (cls) => ROTAS.map(([k, nome, href]) => `<a href="${href}" ${r === k ? 'aria-current="page"' : ""}>${I[k]}<span>${cls ? CURTO[k] : nome}</span>${k === "leads" && quentesNovas ? `<span class="bolha">${quentesNovas}</span>` : ""}</a>`).join("");
    E.ceu?.parar(); E.ceu = null;
    raiz.innerHTML = `
      <div class="app">
        <header class="ceu"><canvas id="ceuTopo" aria-hidden="true"></canvas><div class="ceu-dentro">
          <a class="marca" href="#leads"><span>${LOGO}<small>${esc(E.org?.nome || "")}</small></span></a>
          <nav class="nav" aria-label="Principal">${nav(false)}</nav>
          <div class="ceu-fim">
            ${API.demo ? `<span class="demo-tag">Demonstração</span>` : ""}
            <div class="carga" title="Contatos de hoje"><span>Hoje</span><b id="cargaN">${E.contatos}/${meta}</b><span id="cargaP">${pilhaMeta(E.contatos, meta)}</span></div>
            <button class="btn raio" data-acao="varrer">${I.raio} Nova varredura</button>
          </div>
        </div></header>
        <main class="palco" id="palco"></main>
        <nav class="nav-baixo" aria-label="Principal">${nav(true)}</nav>
      </div>`;
    E.ceuTopo?.parar(); E.ceuTopo = Tempestade($("#ceuTopo"), { ambiente: true, soCeu: true });
    const tela = { leads: telaLeads, rotina: telaRotina, funil: telaFunil, varreduras: telaVarreduras, ajustes: telaAjustes }[r];
    tela($("#palco"));
  }

  // ------------------------------------------------------- oportunidades
  const viuPrevia = (l) => (E.previas?.[l.id]?.vistas || 0) > 0;
  const seloPrevia = (l) => {
    const pv = E.previas?.[l.id]; if (!pv) return "";
    return pv.vistas ? `<span class="selo viu">Abriu a prévia${pv.vistas > 1 ? ` ${pv.vistas}x` : ""}</span>` : `<span class="selo">Prévia pronta</span>`;
  };

  function filtrarLeads() {
    const f = E.f, q = f.busca.trim().toLowerCase();
    let l = E.leads.filter((x) => {
      if (f.varredura && x.varredura_id !== f.varredura) return false;
      if (f.etapa === "ativas" && (x.etapa === "ganha" || x.etapa === "perdida")) return false;
      if (f.etapa !== "ativas" && f.etapa !== "todas" && x.etapa !== f.etapa) return false;
      if (f.sit === "quentes" && x.score < 70) return false;
      if (f.sit === "viram" && !viuPrevia(x)) return false;
      if (f.sit === "sem_site" && !["sem_site", "so_rede"].includes(x.situacao)) return false;
      if (["fora_do_ar", "refazer", "ok"].includes(f.sit) && x.situacao !== f.sit) return false;
      if (q && !`${x.nome} ${x.categoria} ${x.endereco} ${x.telefone}`.toLowerCase().includes(q)) return false;
      return true;
    });
    const ord = {
      quente: (a, b) => b.score - a.score,
      valor: (a, b) => valor(b) - valor(a),
      avaliacoes: (a, b) => (b.avaliacoes || 0) - (a.avaliacoes || 0),
      recentes: (a, b) => String(b.criado).localeCompare(String(a.criado)),
    }[f.ordem];
    return l.sort(ord);
  }

  function telaLeads(p) {
    const ativos = E.leads.filter((l) => !["ganha", "perdida"].includes(l.etapa));
    const conta = (fn) => E.leads.filter(fn).length;
    const pipeline = ativos.reduce((a, l) => a + valor(l), 0);
    const chips = [
      ["todos", "Todos", E.leads.length], ["quentes", "Quentes", conta((l) => l.score >= 70)], ...(conta(viuPrevia) ? [["viram", "Abriram a prévia", conta(viuPrevia)]] : []),
      ["sem_site", "Sem site", conta((l) => ["sem_site", "so_rede"].includes(l.situacao))], ["fora_do_ar", "Fora do ar", conta((l) => l.situacao === "fora_do_ar")],
      ["refazer", "Pra refazer", conta((l) => l.situacao === "refazer")], ["ok", "Site ok", conta((l) => l.situacao === "ok")],
    ];
    p.innerHTML = `
      <header class="topo">
        <div><h1>Oportunidades</h1><p>Empresas auditadas, da mais quente pra mais fria.</p></div>
        <div class="acoes"><button class="btn prin" data-acao="varrer">${I.mais} Nova varredura</button></div>
      </header>
      <section class="placar" aria-label="Resumo">
        <div class="tile"><span>Empresas</span><b>${E.leads.length}</b></div>
        <div class="tile destaque"><span>Quentes (70+)</span><b>${conta((l) => l.score >= 70)}</b></div>
        <div class="tile"><span>Sem site</span><b>${conta((l) => ["sem_site", "so_rede"].includes(l.situacao))}</b></div>
        <div class="tile verde"><span>Em jogo</span><b>${reais(pipeline)}</b></div>
      </section>
      ${E.leads.length ? `
      <section class="filtros" aria-label="Filtros">
        <div class="chips" role="group" aria-label="Situação">${chips.map(([k, t, n]) => `<button class="chip" data-sit="${k}" aria-pressed="${E.f.sit === k}">${t} <span class="n">${n}</span></button>`).join("")}</div>
        <label class="busca"><span class="sr">Buscar</span>${I.lupa}<input class="ent" id="busca" placeholder="Buscar nome, rua, telefone" value="${esc(E.f.busca)}"></label>
        <select class="ent" id="fVar" aria-label="Varredura"><option value="">Todas as varreduras</option>${E.varreduras.map((v) => `<option value="${v.id}" ${E.f.varredura === v.id ? "selected" : ""}>${esc(v.nicho)} · ${esc(v.cidade)}</option>`).join("")}</select>
        <select class="ent" id="fEtapa" aria-label="Etapa"><option value="ativas">Em aberto</option><option value="todas">Todas as etapas</option>${ETAPAS.map(([k, t]) => `<option value="${k}" ${E.f.etapa === k ? "selected" : ""}>${t}</option>`).join("")}</select>
        <select class="ent" id="fOrdem" aria-label="Ordem">
          <option value="quente">Mais quentes</option><option value="valor" ${E.f.ordem === "valor" ? "selected" : ""}>Maior valor</option>
          <option value="avaliacoes" ${E.f.ordem === "avaliacoes" ? "selected" : ""}>Mais avaliações</option><option value="recentes" ${E.f.ordem === "recentes" ? "selected" : ""}>Mais recentes</option>
        </select>
      </section>
      <section class="grade" id="grade"></section>` : vazioLeads()}`;
    if (!E.leads.length) return ligarVazio();
    $("#fEtapa").value = E.f.etapa;
    desenharGrade();
    $$("[data-sit]", p).forEach((b) => b.onclick = () => { E.f.sit = b.dataset.sit; $$("[data-sit]", p).forEach((x) => x.setAttribute("aria-pressed", x === b)); desenharGrade(); });
    $("#busca").oninput = (e) => { E.f.busca = e.target.value; desenharGrade(); };
    $("#fVar").onchange = (e) => { E.f.varredura = e.target.value; desenharGrade(); };
    $("#fEtapa").onchange = (e) => { E.f.etapa = e.target.value; desenharGrade(); };
    $("#fOrdem").onchange = (e) => { E.f.ordem = e.target.value; desenharGrade(); };
  }

  function ligarVazio() {
    const cv = $("#ceuVazio"); if (!cv) return;
    E.ceu?.parar(); E.ceu = Tempestade(cv, { ambiente: true, horizonte: 0.45 });
  }

  function vazioLeads() {
    return `<section class="vazio">
      <canvas id="ceuVazio"></canvas>
      <h2>Céu limpo por enquanto</h2>
      <p>Escolha um nicho e uma cidade. Em menos de um minuto o Zeus traz as empresas, audita cada site e diz por onde começar.</p>
      <button class="btn prin" data-acao="varrer">${I.mais} Fazer a primeira varredura</button></section>`;
  }

  function desenharGrade() {
    const g = $("#grade"); if (!g) return;
    const lista = filtrarLeads();
    if (!lista.length) { g.innerHTML = `<p class="vazio" style="grid-column:1/-1">Nada com esses filtros.</p>`; return; }
    g.innerHTML = lista.slice(0, 300).map((l) => cardLead(l)).join("");
  }

  function seloSituacao(l) {
    const s = M.SITUACAO[l.situacao] || M.SITUACAO.ok;
    const rotulo = l.situacao === "so_rede" ? `Só ${l.auditoria?.rede_social || "rede social"}` : s.rotulo;
    return `<span class="selo ${s.cor}">${esc(rotulo)}</span>`;
  }

  function cardLead(l) {
    const t = tempo(l), fit = M.encaixes(l, E.servicos)[0], v = valor(l);
    const provas = (l.auditoria?.provas || []).filter((x) => !/★/.test(x)).slice(0, 3);
    return `<article class="card t-${t}">
      ${volt(l.score)}
      <div class="nome"><h3>${esc(l.nome)}</h3><p class="sub">${esc(l.categoria || l.nicho || "")}${l.avaliacoes ? `, ${nota(l.nota_google)}★ em ${l.avaliacoes} avaliações` : ""}</p>
        <div class="selos">${seloSituacao(l)}${seloPrevia(l)}${l.etapa !== "nova" ? `<span class="selo etapa">${ETAPA_NOME[l.etapa]}</span>` : ""}${!l.telefone ? `<span class="selo">Sem telefone</span>` : M.ehCelular(l.telefone) ? "" : `<span class="selo">Telefone fixo</span>`}</div></div>
      <ul class="provas">${provas.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
      <div class="encaixe">${fit && fit.pct >= 50 ? `<span>Ofereça <b>${esc(fit.servico.nome)}</b></span><span class="valor">${v ? reais(v) : ""}</span>` : `<span>Sem oferta clara</span>`}</div>
      <div class="acoes">
        <button class="btn" data-raio="${l.id}">Raio-X</button>
        ${l.telefone ? `<button class="btn zap" data-zap="${l.id}">${I.zap} WhatsApp</button>` : `<a class="btn" href="${esc(l.maps_url)}" target="_blank" rel="noopener">Ver no Maps</a>`}
      </div>
    </article>`;
  }

  // ------------------------------------------------------------- raio-x
  function abrirRaio(id, aba) {
    const l = E.leads.find((x) => x.id === id); if (!l) return;
    fecharGaveta();
    E.lead = l; E.aba = aba || "mensagem"; E.variante = 0;
    E.tom = (l.avaliacoes >= 50 && l.nota_google >= 4.4) ? "elogio" : "consultivo";
    E.texto = mensagemDe(l, E.tom, 0);
    const veu = document.createElement("div"); veu.className = "veu"; veu.dataset.fechar = "";
    const g = document.createElement("aside"); g.className = "gaveta"; g.setAttribute("role", "dialog"); g.setAttribute("aria-modal", "true"); g.setAttribute("aria-label", "Raio-X de " + l.nome);
    document.body.append(veu, g);
    desenharGaveta();
    document.body.style.overflow = "hidden";
    setTimeout(() => $(".gaveta .fecha")?.focus(), 50);
  }

  function fecharGaveta() {
    $(".gaveta")?.remove(); $(".veu")?.remove(); document.body.style.overflow = ""; E.lead = null;
  }

  function desenharGaveta() {
    const l = E.lead, g = $(".gaveta"); if (!l || !g) return;
    const t = tempo(l);
    const abas = [["mensagem", "Mensagem"], ["diagnostico", "Diagnóstico"], ["servicos", "O que vender"], ["negociacao", "Negociação"]];
    g.innerHTML = `
      <header class="g-topo">
        ${volt(l.score, "grande")}
        <div style="min-width:0">
          <h2>${esc(l.nome)}</h2>
          <p class="sub">${esc(l.endereco || l.site || "")}</p>
          <div class="links">${seloSituacao(l)}${seloPrevia(l)}${l.avaliacoes ? `<span class="selo">${nota(l.nota_google)}★ · ${l.avaliacoes} avaliações</span>` : ""}<span class="selo etapa">${ETAPA_NOME[l.etapa]}</span></div>
        </div>
        <button class="fecha" data-fechar aria-label="Fechar">${I.x}</button>
      </header>
      <nav class="abas" role="tablist">${abas.map(([k, n]) => `<button role="tab" data-aba="${k}" aria-selected="${E.aba === k}">${n}</button>`).join("")}</nav>
      <div class="g-corpo" id="gCorpo">${corpoAba(l)}</div>
      ${E.aba === "mensagem" ? pesMensagem(l) : ""}`;
    ligarAba(l);
  }

  function pesMensagem(l) {
    return `<footer class="g-pe">
      <button class="btn" data-copiar>${I.copia} Copiar</button>
      ${l.telefone ? `<a class="btn zap" data-enviar href="${esc(M.linkWhats(l.telefone, E.texto))}" target="_blank" rel="noopener">${I.zap} Abrir no WhatsApp</a>` : `<button class="btn" disabled>Sem telefone</button>`}
    </footer>`;
  }

  function blocoPrevia(l) {
    const pv = E.previas?.[l.id];
    if (pv) return `<div class="bloco previa"><h4>Prévia do site</h4>
      <p>${pv.vistas ? `Aberta ${pv.vistas} ${pv.vistas === 1 ? "vez" : "vezes"}${pv.vista_em ? `, a última em ${new Date(pv.vista_em).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}` : ""}.` : "Ainda não foi aberta. O link já está na mensagem."}</p>
      <a class="btn peq" href="${esc(linkPrevia(pv))}" target="_blank" rel="noopener">Ver a prévia</a></div>`;
    if (l.situacao === "ok") return "";
    return `<div class="bloco previa"><h4>Prévia do site</h4><p>Uma página de exemplo com o nome, a nota e o endereço da empresa. O link entra na mensagem.</p>
      <button class="btn peq" data-gerar-previa>Gerar prévia</button></div>`;
  }

  function corpoAba(l) {
    const a = l.auditoria || {};
    if (E.aba === "mensagem") {
      return `
        <div class="bloco"><h4>Tom da conversa</h4>
          <div class="tons" role="group">${M.TONS.map((k) => `<button class="chip" data-tom="${k}" aria-pressed="${E.tom === k}">${M.ROTULO_TOM[k]}</button>`).join("")}
          <button class="chip" data-outra>${I.gira} Outra versão</button></div></div>
        <label class="campo"><span>Mensagem (pode editar)</span><textarea class="ent" id="texto" rows="11">${esc(E.texto)}</textarea></label>
        ${!l.telefone ? `<p class="dica">Essa empresa não tem telefone no Google. Tente pelo Instagram ou pelo site.</p>`
          : !M.ehCelular(l.telefone) ? `<p class="dica">O número ${esc(l.telefone)} parece fixo. Pode não ter WhatsApp, mas vale tentar ou ligar.</p>` : ""}
        ${blocoPrevia(l)}
        ${!E.org?.assinatura ? `<p class="dica">Dica: em Ajustes, coloque seu nome e o da agência pra mensagem já sair assinada.</p>` : ""}`;
    }
    if (E.aba === "diagnostico") {
      const sn = (b) => (b ? `<dd class="sim">Sim</dd>` : `<dd class="nao">Não</dd>`);
      const temSite = l.situacao === "ok" || l.situacao === "refazer";
      const biblioteca = "https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=BR&search_type=keyword_unordered&q=" + encodeURIComponent(M.nomeCurto(l.nome));
      return `
        <div class="bloco"><h4>O que encontramos</h4>
          <ul class="provas">${(a.provas || []).map((x) => `<li>${esc(x)}</li>`).join("") || "<li>Nenhum problema grave.</li>"}</ul></div>
        ${temSite ? `<div class="bloco"><h4>Auditoria do site</h4><dl class="check">
          <dt>Abre com cadeado (https)</dt>${sn(a.https)}
          <dt>Adaptado para celular</dt>${sn(a.mobile)}
          <dt>Botão de WhatsApp</dt>${sn(a.whatsapp)}
          <dt>Formulário de contato</dt>${sn(a.formulario)}
          <dt>Agendamento online</dt>${sn(a.agendamento)}
          <dt>Pixel da Meta</dt>${sn(a.pixel_meta)}
          <dt>Tag do Google Ads</dt>${sn(a.google_ads)}
          <dt>Google Analytics</dt>${sn(a.analytics)}
          ${a.ms ? `<dt>Tempo para abrir</dt><dd>${(a.ms / 1000).toFixed(1).replace(".", ",")}s</dd>` : ""}
          ${a.plataforma ? `<dt>Feito em</dt><dd>${esc(a.plataforma)}</dd>` : ""}
          ${a.ano ? `<dt>Ano no rodapé</dt><dd>${a.ano}</dd>` : ""}
        </dl></div>` : ""}
        <div class="bloco"><h4>Links</h4><div class="chips">
          ${l.site ? `<a class="btn peq" href="${esc(/^https?:/.test(l.site) ? l.site : "http://" + l.site)}" target="_blank" rel="noopener">Abrir site</a>` : ""}
          ${l.maps_url ? `<a class="btn peq" href="${esc(l.maps_url)}" target="_blank" rel="noopener">Google Maps</a>` : ""}
          ${l.telefone ? `<a class="btn peq" href="tel:${esc(l.telefone.replace(/\D/g, ""))}">Ligar ${esc(l.telefone)}</a>` : ""}
          <a class="btn peq" href="${biblioteca}" target="_blank" rel="noopener">Anúncios na Meta</a>
        </div></div>
        ${a.em ? `<p class="sub" style="color:var(--apagado);font-size:12px">Auditado em ${new Date(a.em).toLocaleString("pt-BR")}</p>` : ""}`;
    }
    if (E.aba === "servicos") {
      const enc = M.encaixes(l, E.servicos);
      return `<div class="bloco"><h4>Encaixe com o que você vende</h4>
        ${enc.map((e) => `<div class="fit"><header><span>${esc(e.servico.nome)}</span><span class="num">${e.pct}%</span></header>
          <div class="barra"><i style="--p:${e.pct}%"></i></div>
          <p>${e.motivos.length ? esc(e.motivos.join(" · ")) : "Nenhum sinal desse serviço nessa empresa."}</p>
          <p>${reais(e.servico.preco_min)} a ${reais(e.servico.preco_max)}${e.servico.recorrente ? " por mês" : ""}</p></div>`).join("")}
        </div><p class="dica">Os pesos de cada serviço ficam em Ajustes. Mude lá e o encaixe recalcula na hora.</p>`;
    }
    return `
      <div class="duas">
        <label class="campo"><span>Etapa</span><select class="ent" id="nEtapa">${ETAPAS.map(([k]) => `<option value="${k}" ${l.etapa === k ? "selected" : ""}>${ETAPA_NOME[k]}</option>`).join("")}</select></label>
        <label class="campo"><span>Valor do negócio (R$)</span><input class="ent" id="nValor" inputmode="numeric" placeholder="${valor(l) || ""}" value="${l.valor ?? ""}"></label>
      </div>
      <label class="campo"><span>Anotações</span><textarea class="ent" id="nNotas" rows="5" placeholder="Com quem falou, o que pediu, quando retornar…">${esc(l.notas)}</textarea></label>
      <button class="btn prin" data-salvar-neg>Salvar</button>
      <div class="bloco"><h4>Histórico</h4><ul class="historico" id="hist"><li>Carregando…</li></ul></div>`;
  }

  function ligarAba(l) {
    const g = $(".gaveta");
    $$("[data-aba]", g).forEach((b) => b.onclick = () => { E.aba = b.dataset.aba; desenharGaveta(); });
    if (E.aba === "mensagem") {
      const linkZap = () => { const a = $("[data-enviar]", g); if (a) a.href = M.linkWhats(l.telefone, E.texto); };
      const gp = $("[data-gerar-previa]", g);
      if (gp) gp.onclick = async () => {
        gp.disabled = true;
        const pv = await tenta(() => API.criarPrevia(l.id, window.dadosPrevia(l)));
        if (!pv) { gp.disabled = false; return; }
        E.previas[l.id] = pv; E.texto = mensagemDe(l, E.tom, E.variante); desenharGaveta(); toast("Prévia pronta. O link já está na mensagem.");
      };
      $("#texto").oninput = (e) => { E.texto = e.target.value; linkZap(); };
      $$("[data-tom]", g).forEach((b) => b.onclick = () => { E.tom = b.dataset.tom; E.variante = 0; E.texto = mensagemDe(l, E.tom, 0); desenharGaveta(); });
      $("[data-outra]", g).onclick = () => { E.variante++; E.texto = mensagemDe(l, E.tom, E.variante); $("#texto").value = E.texto; linkZap(); };
      $("[data-copiar]", g).onclick = () => copiar(E.texto);
      const env = $("[data-enviar]", g);
      if (env) env.onclick = () => { setTimeout(() => marcarContato(l, E.texto), 0); };
    }
    if (E.aba === "negociacao") {
      $("[data-salvar-neg]", g).onclick = async () => {
        const etapa = $("#nEtapa").value, v = $("#nValor").value.replace(/[^\d,]/g, "").replace(",", ".");
        const antes = l.etapa;
        const novo = await tenta(() => API.salvarLead(l.id, { etapa, valor: v === "" ? null : +v, notas: $("#nNotas").value }));
        Object.assign(l, novo);
        if (antes !== etapa) await API.evento(l.id, "etapa", `${ETAPA_NOME[antes]} → ${ETAPA_NOME[etapa]}`).catch(() => {});
        toast(etapa === "ganha" && antes !== "ganha" ? "Fechou!" : "Salvo.");
        desenharGaveta(); refrescarFundo();
      };
      API.eventos(l.id).then((ev) => {
        const h = $("#hist"); if (!h) return;
        const nomes = { whatsapp: "Mensagem no WhatsApp", etapa: "Etapa", pulo: "Pulado na rotina", nota: "Nota" };
        h.innerHTML = ev.length ? ev.map((e) => `<li><time>${new Date(e.criado).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })}</time><span>${esc(nomes[e.tipo] || e.tipo)}${e.texto && e.tipo !== "whatsapp" ? ": " + esc(e.texto) : ""}</span></li>`).join("") : "<li>Nada ainda.</li>";
      }).catch(() => {});
    }
  }

  async function copiar(t) {
    try { await navigator.clipboard.writeText(t); toast("Mensagem copiada."); }
    catch { const a = document.createElement("textarea"); a.value = t; document.body.appendChild(a); a.select(); document.execCommand("copy"); a.remove(); toast("Mensagem copiada."); }
  }

  async function marcarContato(l, texto) {
    const p = { contatado_em: new Date().toISOString() };
    if (l.etapa === "nova") p.etapa = "contatada";
    try {
      Object.assign(l, await API.salvarLead(l.id, p));
      await API.evento(l.id, "whatsapp", texto);
      E.contatos++;
      toast(E.contatos === (E.org?.meta_diaria || 5) ? "Meta do dia batida!" : "Marcado como contatado.");
    } catch (e) { toast(e.message); }
    refrescarFundo();
  }

  function refrescarFundo() {
    const r = rotaAtual();
    if (r === "leads") { desenharGrade(); atualizarLado(); }
    else if (r === "funil" && !$(".gaveta")) moldura();
    else atualizarLado();
  }

  function atualizarLado() {
    const meta = E.org?.meta_diaria || 5;
    if ($("#cargaN")) { $("#cargaN").textContent = `${E.contatos}/${meta}`; $("#cargaP").innerHTML = pilhaMeta(E.contatos, meta); }
  }


  // ------------------------------------------------------------- rotina
  function proximoDaRotina() {
    const hoje = new Date().toDateString();
    return E.leads.filter((l) => l.etapa === "nova" && l.telefone && !(l.pulado_em && new Date(l.pulado_em).toDateString() === hoje))
      .sort((a, b) => (M.ehCelular(b.telefone) - M.ehCelular(a.telefone)) || (!!E.previas?.[b.id] - !!E.previas?.[a.id]) || (b.score - a.score))[0];
  }

  // Contatados que abriram a prévia depois da mensagem e ainda não avançaram
  function retornos() {
    return E.leads.filter((l) => {
      const pv = E.previas?.[l.id];
      return pv?.vista_em && l.etapa === "contatada" && (!l.contatado_em || new Date(pv.vista_em) > new Date(l.contatado_em));
    }).sort((a, b) => new Date(E.previas[b.id].vista_em) - new Date(E.previas[a.id].vista_em));
  }
  function quando(t) {
    if (!t) return "";
    const m = Math.round((Date.now() - new Date(t)) / 60000);
    return m < 60 ? `há ${Math.max(1, m)} min` : m < 1440 ? `há ${Math.round(m / 60)} h` : new Date(t).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
  }

  function telaRotina(p) {
    const meta = E.org?.meta_diaria || 5, l = proximoDaRotina(), feito = E.contatos >= meta;
    const restantes = E.leads.filter((x) => x.etapa === "nova" && x.telefone).length;
    p.innerHTML = `
      <header class="topo"><div><h1>Rotina do dia</h1><p>Dez minutos, ${meta} conversas. Um lead por vez, mensagem pronta.</p></div></header>
      <div class="rotina">
        <section id="rotCard"></section>
        <aside class="rot-lado">
          <div class="meta-grande"><p class="sub">Contatos hoje</p><b>${E.contatos}<small>/${meta}</small></b>${pilhaMeta(E.contatos, meta)}</div>
          ${retornos().length ? `<div class="painel retornos"><p class="sub">Abriram a prévia depois da sua mensagem</p>
            <ul>${retornos().slice(0, 6).map((x) => `<li><button class="link" data-raio="${x.id}">${esc(x.nome)}</button><span>${quando(E.previas[x.id].vista_em)}</span></li>`).join("")}</ul>
            <p class="sub" style="font-size:13px">Interesse quente: chame de novo enquanto a prévia está fresca.</p></div>` : ""}
          <div class="painel"><p class="sub">Na fila com telefone</p><b class="num" style="font-size:28px">${restantes}</b>
            <p class="sub" style="font-size:13px">A fila começa pelos celulares de nota mais alta.</p></div>
        </aside>
      </div>`;
    const c = $("#rotCard");
    if (!l) {
      c.innerHTML = `<div class="vazio"><h2>Fila zerada</h2><p>Não tem lead novo com telefone. Faça uma nova varredura pra encher a fila.</p><button class="btn prin" data-acao="varrer">${I.mais} Nova varredura</button></div>`;
      return;
    }
    if (feito && !E.rotinaExtra) {
      c.innerHTML = `<div class="rot-card festa"><div class="trofeu" aria-hidden="true"></div><h2>Meta do dia batida</h2><p class="sub">${E.contatos} empresas abordadas hoje. Agora é responder quem chamar de volta.</p>
        <button class="btn" data-mais-um>Continuar mesmo assim</button></div>`;
      $("[data-mais-um]").onclick = () => { E.rotinaExtra = true; telaRotina(p); };
      return;
    }
    const t = tempo(l);
    E.rotTexto = mensagemDe(l, E.rotTom, E.rotVar);
    c.innerHTML = `<article class="rot-card">
      <div class="card-topo">${volt(l.score, "grande")}
        <div><h2>${esc(l.nome)}</h2><p class="sub">${esc(l.categoria || l.nicho)}${l.avaliacoes ? ` · ${nota(l.nota_google)}★ (${l.avaliacoes})` : ""} · ${esc(l.telefone)}</p>
        <div class="selos" style="margin-top:8px">${seloSituacao(l)}${seloPrevia(l)}</div></div></div>
      <ul class="provas">${(l.auditoria?.provas || []).slice(0, 3).map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
      <div class="tons">${M.TONS.map((k) => `<button class="chip" data-rtom="${k}" aria-pressed="${E.rotTom === k}">${M.ROTULO_TOM[k]}</button>`).join("")}<button class="chip" data-routra>${I.gira} Outra</button></div>
      <textarea class="ent" id="rotTexto" rows="9" aria-label="Mensagem">${esc(E.rotTexto)}</textarea>
      <div class="acoes" style="display:flex;gap:8px;flex-wrap:wrap">
        <a class="btn zap" style="flex:2" data-rot-enviar href="${esc(M.linkWhats(l.telefone, E.rotTexto))}" target="_blank" rel="noopener">${I.zap} Enviar no WhatsApp e próximo</a>
        <button class="btn" style="flex:1" data-rot-pular>Pular</button>
        <button class="btn fant" data-raio="${l.id}">Raio-X</button>
      </div></article>`;
    const linkRot = () => { $("[data-rot-enviar]", c).href = M.linkWhats(l.telefone, E.rotTexto); };
    $("#rotTexto").oninput = (e) => { E.rotTexto = e.target.value; linkRot(); };
    $$("[data-rtom]", c).forEach((b) => b.onclick = () => { E.rotTom = b.dataset.rtom; E.rotVar = 0; telaRotina(p); });
    $("[data-routra]", c).onclick = () => { E.rotVar++; E.rotTexto = mensagemDe(l, E.rotTom, E.rotVar); $("#rotTexto").value = E.rotTexto; linkRot(); };
    $("[data-rot-enviar]", c).onclick = () => { setTimeout(async () => { await marcarContato(l, E.rotTexto); E.rotVar = 0; moldura(); }, 0); };
    $("[data-rot-pular]", c).onclick = async () => {
      Object.assign(l, await tenta(() => API.salvarLead(l.id, { pulado_em: new Date().toISOString() })));
      API.evento(l.id, "pulo", "").catch(() => {});
      E.rotVar = 0; telaRotina(p);
    };
  }

  // -------------------------------------------------------------- funil
  function telaFunil(p) {
    p.innerHTML = `<header class="topo"><div><h1>Funil</h1><p>Arraste o card pra mudar de etapa. Toque pra abrir o Raio-X.</p></div></header>
      <div class="funil">${ETAPAS.map(([k, n]) => {
        const ls = E.leads.filter((l) => l.etapa === k).sort((a, b) => b.score - a.score);
        const soma = ls.reduce((a, l) => a + valor(l), 0);
        return `<section class="coluna" data-col="${k}"><header><h3>${n}</h3><span class="n">${ls.length}</span><span class="soma">${soma ? reais(soma) : ""}</span></header>
          <div class="lista">${ls.slice(0, k === "nova" ? 60 : 200).map((l) => `<div class="mini" draggable="true" data-id="${l.id}" data-raio="${l.id}" data-aba-ini="negociacao">
            <b>${esc(l.nome)}</b><div class="linha"><span>${esc(M.SITUACAO[l.situacao]?.rotulo || "")}</span><span class="num">${l.score}</span></div>
            ${valor(l) ? `<div class="linha"><span>Valor</span><span class="num">${reais(valor(l))}</span></div>` : ""}</div>`).join("")}
            ${k === "nova" && ls.length > 60 ? `<p class="sub" style="text-align:center;font-size:12px">+${ls.length - 60} em Oportunidades</p>` : ""}</div></section>`;
      }).join("")}</div>`;
    let arrastado = null;
    $$(".mini", p).forEach((m) => {
      m.addEventListener("dragstart", (e) => { arrastado = m.dataset.id; m.classList.add("arrastando"); e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", arrastado); });
      m.addEventListener("dragend", () => m.classList.remove("arrastando"));
    });
    $$(".coluna", p).forEach((c) => {
      c.addEventListener("dragover", (e) => { e.preventDefault(); c.classList.add("sobre"); });
      c.addEventListener("dragleave", () => c.classList.remove("sobre"));
      c.addEventListener("drop", async (e) => {
        e.preventDefault(); c.classList.remove("sobre");
        const id = e.dataTransfer.getData("text/plain") || arrastado, l = E.leads.find((x) => x.id === id), etapa = c.dataset.col;
        if (!l || l.etapa === etapa) return;
        const antes = l.etapa;
        Object.assign(l, await tenta(() => API.salvarLead(id, { etapa })));
        API.evento(id, "etapa", `${ETAPA_NOME[antes]} → ${ETAPA_NOME[etapa]}`).catch(() => {});
        if (etapa === "ganha") toast("Fechou!");
        telaFunil(p);
      });
    });
  }

  // ---------------------------------------------------------- varreduras
  const CAPITAIS = [["Rio Branco","AC"],["Maceió","AL"],["Macapá","AP"],["Manaus","AM"],["Salvador","BA"],["Fortaleza","CE"],["Brasília","DF"],
    ["Vitória","ES"],["Goiânia","GO"],["São Luís","MA"],["Cuiabá","MT"],["Campo Grande","MS"],["Belo Horizonte","MG"],["Belém","PA"],["João Pessoa","PB"],
    ["Curitiba","PR"],["Recife","PE"],["Teresina","PI"],["Rio de Janeiro","RJ"],["Natal","RN"],["Porto Alegre","RS"],["Porto Velho","RO"],["Boa Vista","RR"],
    ["Florianópolis","SC"],["São Paulo","SP"],["Aracaju","SE"],["Palmas","TO"]].map(([cidade, uf]) => ({ cidade, uf }));
  const LIMITE_DIA = 28;
  const buscasPorCidade = (vol) => Math.ceil(vol / 20);

  function telaVarreduras(p) {
    const st = { fila: "Na fila", buscando: "Buscando…", auditando: "Auditando…", pronta: "Pronta", erro: "Deu erro" };
    const custo = E.cacadas.filter((c) => c.ativa).reduce((t, c) => t + Math.min(c.por_dia, c.cidades.length) * buscasPorCidade(c.volume), 0);
    p.innerHTML = `<header class="topo"><div><h1>Varreduras</h1><p>As buscas que rodam sozinhas e cada busca que já foi feita.</p></div>
      <div class="acoes"><button class="btn" data-nova-cacada>${I.mais} Busca automática</button><button class="btn prin" data-acao="varrer">${I.mais} Nova varredura</button></div></header>
      <section class="cacadas">
        <header><h2>Buscas automáticas</h2>
          <p>${API.demo ? "Na demonstração elas ficam salvas, mas não rodam." : `Rodam sozinhas todo dia, uma cidade a cada 4 minutos. Uso do Google hoje: <b>${E.uso}</b> de ${LIMITE_DIA} buscas grátis.`}</p></header>
        ${E.cacadas.length ? `<div class="vars">${E.cacadas.map((c) => {
          const n = c.cidades.length, dia = Math.min(c.por_dia, n), volta = Math.ceil(n / dia);
          return `<article class="var cacada${c.ativa ? "" : " pausada"}">
            <div class="ico">${I.gira}</div>
            <div><h3>${esc(c.nicho)} · ${n === 27 ? "27 capitais" : n === 1 ? esc(c.cidades[0].cidade) + "/" + esc(c.cidades[0].uf) : n + " cidades"}</h3>
              <p>${c.ativa ? `${dia} ${dia === 1 ? "cidade" : "cidades"} por dia a partir das ${c.hora}h, ${c.volume} empresas em cada${n > 1 ? `. Dá a volta em ${volta} ${volta === 1 ? "dia" : "dias"}` : ""}.` : "Pausada."}
              ${c.ultimo_status ? `<br>Última: ${esc(c.ultimo_status)}` : ""}</p></div>
            <div class="nums"><div><b>${(c.indice % n) + 1}/${n}</b><span>Próxima</span></div>
              <div><button class="btn peq" data-pausar="${c.id}">${c.ativa ? "Pausar" : "Retomar"}</button></div>
              <div><button class="btn peq fantasma" data-apagar-cacada="${c.id}" aria-label="Apagar busca automática">${I.x}</button></div></div></article>`;
        }).join("")}</div>
        ${custo > LIMITE_DIA ? `<p class="dica">Essas buscas pedem ${custo} consultas por dia e o limite grátis é ${LIMITE_DIA}. As que passarem do limite ficam pro dia seguinte.</p>` : ""}`
        : `<div class="painel vazio-cacada"><p>Ex.: escritórios de advocacia nas 27 capitais, 9 por dia. Todo dia você acorda com leads novos e prévias prontas pros quentes.</p>
            <button class="btn prin" data-nova-cacada>${I.mais} Criar a primeira</button></div>`}
      </section>
      <section class="cacadas"><header><h2>Histórico</h2></header>
      ${E.varreduras.length ? `<div class="vars">${E.varreduras.map((v) => `<article class="var">
        <div class="ico">${v.cidade === "—" ? I.lista : I.varreduras}</div>
        <div><h3>${esc(v.nicho)}${v.cidade !== "—" ? ` · ${esc(v.cidade)}${v.uf ? "/" + esc(v.uf) : ""}` : ""}</h3>
          <p>${new Date(v.criado).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })} · ${st[v.status] || v.status}${v.status === "erro" && v.erro ? ": " + esc(v.erro) : ""}</p></div>
        <div class="nums"><div><b>${v.total}</b><span>Empresas</span></div><div class="q"><b>${v.quentes}</b><span>Quentes</span></div>
          <div><button class="btn peq" data-ver-var="${v.id}">Ver leads</button></div></div></article>`).join("")}</div>` : `<p class="dica">Nenhuma varredura ainda. As buscas automáticas aparecem aqui assim que rodarem.</p>`}</section>`;
    ligarVazio();
    $$("[data-ver-var]", p).forEach((b) => b.onclick = () => { E.f = { ...E.f, varredura: b.dataset.verVar, sit: "todos", etapa: "todas" }; location.hash = "#leads"; });
    $$("[data-nova-cacada]", p).forEach((b) => b.onclick = abrirCacada);
    $$("[data-pausar]", p).forEach((b) => b.onclick = async () => {
      const c = E.cacadas.find((x) => x.id === b.dataset.pausar);
      const n = await tenta(() => API.salvarCacada({ id: c.id, ativa: !c.ativa })); if (!n) return;
      Object.assign(c, n); toast(c.ativa ? "Busca retomada." : "Busca pausada."); telaVarreduras(p);
    });
    $$("[data-apagar-cacada]", p).forEach((b) => b.onclick = async () => {
      const c = E.cacadas.find((x) => x.id === b.dataset.apagarCacada);
      if (b.dataset.certeza !== "1") { b.dataset.certeza = "1"; b.textContent = "Apagar?"; return; }
      await tenta(() => API.apagarCacada(c.id)); E.cacadas = E.cacadas.filter((x) => x !== c); toast("Busca automática apagada."); telaVarreduras(p);
    });
  }

  function abrirCacada() {
    fecharModal();
    const m = document.createElement("div");
    m.className = "modal"; m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true"); m.setAttribute("aria-label", "Nova busca automática");
    m.innerHTML = `<div class="veu" data-fechar-modal></div><div class="caixa" id="caixa"></div>`;
    document.body.appendChild(m); document.body.style.overflow = "hidden";
    const F = { onde: "capitais", volume: 40, por_dia: 9 };
    const c = $("#caixa");
    const desenhar = () => {
      const n = F.onde === "capitais" ? 27 : 1, dia = Math.min(F.por_dia, n), q = dia * buscasPorCidade(F.volume);
      c.innerHTML = `
      <div class="cab"><div><h2>Busca automática</h2><p>O Zeus repete essa busca todo dia, sozinho, e gera prévia pros leads quentes.</p></div>
        <button class="fecha" data-fechar-modal aria-label="Fechar">${I.x}</button></div>
      <form id="fCacada" novalidate>
        <label class="campo"><span>Nicho</span><input class="ent" name="nicho" list="nichosLista" value="${esc(F.nicho || "Escritório de advocacia")}" required>
          <datalist id="nichosLista">${NICHOS.map((x) => `<option value="${esc(x)}">`).join("")}</datalist></label>
        <div class="modo" role="group" aria-label="Onde buscar">
          <button type="button" data-onde="capitais" aria-pressed="${F.onde === "capitais"}"><b>As 27 capitais</b><span>Uma volta pelo Brasil, cidade por cidade</span></button>
          <button type="button" data-onde="uma" aria-pressed="${F.onde === "uma"}"><b>Uma cidade</b><span>Repete todo dia, só traz quem é novo</span></button>
        </div>
        ${F.onde === "uma" ? `<div class="linha3">
          <label class="campo"><span>Cidade</span><input class="ent" name="cidade" value="${esc(F.cidade || "Macapá")}"></label>
          <label class="campo"><span>UF</span><select class="ent" name="uf">${UFS.map((u) => `<option ${u === (F.uf || "AP") ? "selected" : ""}>${u}</option>`).join("")}</select></label></div>` : ""}
        <div class="duas">
          <div class="campo"><span>Empresas por cidade</span><div class="chips">${[20, 40].map((x) => `<button type="button" class="chip" data-vol="${x}" aria-pressed="${F.volume === x}">${x}</button>`).join("")}</div></div>
          ${F.onde === "capitais" ? `<div class="campo"><span>Cidades por dia</span><div class="chips">${[3, 6, 9].map((x) => `<button type="button" class="chip" data-dia="${x}" aria-pressed="${F.por_dia === x}">${x}</button>`).join("")}</div></div>` : ""}
        </div>
        <label class="campo"><span>Começa a partir de</span><select class="ent" name="hora">${[5, 6, 7, 8, 9, 12, 14].map((h) => `<option value="${h}" ${h === (F.hora ?? 5) ? "selected" : ""}>${h}h</option>`).join("")}</select></label>
        <p class="dica">Usa ${q} das ${LIMITE_DIA} buscas grátis por dia${n > 1 ? ` e passa pelas 27 capitais a cada ${Math.ceil(27 / dia)} dias` : ""}.</p>
        <p class="erro" id="erroCacada" aria-live="polite"></p>
        <button class="btn prin" type="submit" style="min-height:52px;font-size:16px">Ligar busca automática</button>
      </form>`;
      const f = $("#fCacada");
      const guarda = () => { F.nicho = f.nicho.value; if (f.cidade) { F.cidade = f.cidade.value; F.uf = f.uf.value; } F.hora = +f.hora.value; };
      $$("[data-onde]", c).forEach((b) => b.onclick = () => { guarda(); F.onde = b.dataset.onde; desenhar(); });
      $$("[data-vol]", c).forEach((b) => b.onclick = () => { guarda(); F.volume = +b.dataset.vol; desenhar(); });
      $$("[data-dia]", c).forEach((b) => b.onclick = () => { guarda(); F.por_dia = +b.dataset.dia; desenhar(); });
      f.onsubmit = async (e) => {
        e.preventDefault(); guarda();
        const nicho = F.nicho.trim(), err = $("#erroCacada");
        if (!nicho) { err.textContent = "Diga o nicho."; return; }
        let cidades = CAPITAIS;
        if (F.onde === "uma") {
          if (!F.cidade?.trim()) { err.textContent = "Diga a cidade."; return; }
          cidades = [{ cidade: F.cidade.trim(), uf: F.uf }];
        } else {
          // começa pela capital mais perto de casa
          const i = CAPITAIS.findIndex((x) => x.uf === (ultimo.uf || "AP"));
          cidades = [...CAPITAIS.slice(Math.max(0, i)), ...CAPITAIS.slice(0, Math.max(0, i))];
        }
        f.querySelector("[type=submit]").disabled = true;
        const nova = await tenta(() => API.salvarCacada({ nicho, cidades, volume: F.volume, por_dia: F.onde === "uma" ? 1 : F.por_dia, hora: F.hora, ativa: true }));
        if (!nova) { f.querySelector("[type=submit]").disabled = false; return; }
        E.cacadas.push(nova); fecharModal(); toast("Busca automática ligada."); if (rotaAtual() === "varreduras") moldura(); else location.hash = "#varreduras";
      };
    };
    desenhar();
    setTimeout(() => $("#fCacada [name=nicho]")?.select(), 50);
  }

  // ------------------------------------------------------------- ajustes
  function telaAjustes(p) {
    const o = E.org || {};
    p.innerHTML = `<header class="topo"><div><h1>Ajustes</h1><p>Quem assina as mensagens, a meta do dia e o que você vende.</p></div></header>
      <div class="ajustes">
        <section class="secao"><header><h2>Sua agência</h2><p>Usado para assinar as mensagens: "Aqui é o Victor, da …". O WhatsApp aparece no rodapé das prévias.</p></header>
          <form class="painel" id="fOrg">
            <div class="quatro">
              <label class="campo"><span>Nome da agência</span><input class="ent" name="nome" value="${esc(o.nome)}" maxlength="60"></label>
              <label class="campo"><span>Quem assina</span><input class="ent" name="assinatura" value="${esc(o.assinatura)}" placeholder="o Victor" maxlength="40"></label>
              <label class="campo"><span>Seu WhatsApp</span><input class="ent" name="whatsapp" value="${esc(o.whatsapp || "")}" placeholder="(96) 99999-0000" maxlength="20" inputmode="tel"></label>
              <label class="campo"><span>Meta diária</span><input class="ent" name="meta_diaria" type="number" min="1" max="100" value="${o.meta_diaria || 5}"></label>
            </div>
            <div><button class="btn prin" type="submit">Salvar</button></div>
          </form></section>

        <section class="secao"><header><h2>O que você vende</h2><p>Toque nos sinais pra dar peso de 0 a 3. Peso 3 quer dizer "esse problema sozinho já vende o serviço". Reputação e nicho contam menos: mostram que a empresa pode pagar, não que precisa.</p></header>
          <div id="servs" class="vars"></div>
          <div><button class="btn" id="novoServ">${I.mais} Adicionar serviço</button></div></section>

        <section class="secao"><header><h2>Conta</h2></header>
          <div class="painel" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
            ${API.demo ? `<p class="demo-aviso" style="flex:1 1 100%">Você está na demonstração. As empresas são fictícias e nada sai deste navegador.</p><button class="btn" id="limparDemo">Zerar demonstração</button>` : ""}
            <button class="btn" id="sair">Sair</button>
          </div></section>
      </div>`;
    $("#fOrg").onsubmit = async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const pch = { nome: String(fd.get("nome")).trim() || "Minha agência", assinatura: String(fd.get("assinatura")).trim(), whatsapp: String(fd.get("whatsapp") || "").replace(/[^\d()+\s-]/g, "").trim(), meta_diaria: Math.max(1, Math.min(100, +fd.get("meta_diaria") || 5)) };
      await tenta(() => API.salvarOrg(o.id, pch)); Object.assign(E.org, pch); toast("Salvo."); moldura();
    };
    desenharServicos();
    $("#novoServ").onclick = async () => {
      const s = await tenta(() => API.salvarServico({ nome: "Novo serviço", descricao: "", preco_min: 0, preco_max: 0, recorrente: false, sinais: {}, ativo: true, ordem: E.servicos.length + 1 }));
      s._aberto = true; E.servicos.push(s); desenharServicos();
      setTimeout(() => $$("#servs .serv-topo .ent").pop()?.select(), 30);
    };
    $("#sair").onclick = async () => {
      API_PRONTO = false; E.ceuTopo?.parar(); E.ceuTopo = null;
      try { await API.sair(); } catch { /* sai mesmo assim */ }
      try { sessionStorage.removeItem("zeus-abertura"); } catch { /* ok */ }
      history.replaceState(null, "", location.pathname + location.search);
      telaEntrada();
    };
    const ld = $("#limparDemo");
    if (ld) ld.onclick = async () => { if (!confirmarDuplo(ld)) return; API.limpar(); await carregar(); toast("Demonstração zerada."); moldura(); };
  }

  function confirmarDuplo(b) {
    if (b.dataset.certeza) return true;
    b.dataset.certeza = "1"; const t = b.textContent; b.textContent = "Toque de novo para confirmar";
    setTimeout(() => { delete b.dataset.certeza; b.textContent = t; }, 3000);
    return false;
  }

  function desenharServicos() {
    const box = $("#servs"); if (!box) return;
    box.innerHTML = E.servicos.map((s) => `<details class="painel dobra" ${s._aberto ? "open" : ""}><summary><b>${esc(s.nome)}</b><span>${reais(s.preco_min)} a ${reais(s.preco_max)}${s.recorrente ? "/mês" : ""} · ${Object.keys(s.sinais || {}).length} sinais${s.ativo === false ? " · desligado" : ""}</span></summary><form class="serv" data-serv="${s.id}">
      <div class="serv-topo"><input class="ent" name="nome" value="${esc(s.nome)}" aria-label="Nome do serviço" maxlength="60">
        <label class="interruptor"><input type="checkbox" name="ativo" ${s.ativo !== false ? "checked" : ""}> Ativo</label></div>
      <label class="campo"><span>Descrição</span><input class="ent" name="descricao" value="${esc(s.descricao)}" maxlength="160"></label>
      <div class="tres">
        <label class="campo"><span>Preço de (R$)</span><input class="ent" name="preco_min" inputmode="numeric" value="${+s.preco_min || 0}"></label>
        <label class="campo"><span>Até (R$)</span><input class="ent" name="preco_max" inputmode="numeric" value="${+s.preco_max || 0}"></label>
        <label class="campo"><span>Cobrança</span><select class="ent" name="recorrente"><option value="0">Valor único</option><option value="1" ${s.recorrente ? "selected" : ""}>Por mês</option></select></label>
      </div>
      <div class="campo"><span>Sinais que puxam esse serviço</span><div class="pesos">${Object.keys(M.SINAIS).map((k) => {
        const pz = +(s.sinais || {})[k] || 0;
        return `<button type="button" class="peso" data-sinal="${k}" data-p="${pz}" aria-label="${esc(M.SINAIS[k])}: peso ${pz}">${esc(M.SINAIS[k])}<i></i></button>`;
      }).join("")}</div></div>
      <div style="display:flex;gap:8px"><button class="btn prin" type="submit">Salvar serviço</button><button class="btn fant" type="button" data-apagar>Apagar</button></div>
    </form></details>`).join("");
    $$("[data-serv]", box).forEach((f) => {
      const s = E.servicos.find((x) => x.id === f.dataset.serv);
      $$(".peso", f).forEach((b) => b.onclick = () => { const n = (+b.dataset.p + 1) % 4; b.dataset.p = n; b.setAttribute("aria-label", `${M.SINAIS[b.dataset.sinal]}: peso ${n}`); });
      f.onsubmit = async (e) => {
        e.preventDefault();
        const fd = new FormData(f), sinais = {};
        $$(".peso", f).forEach((b) => { if (+b.dataset.p) sinais[b.dataset.sinal] = +b.dataset.p; });
        const num = (v) => +String(v).replace(/[^\d,]/g, "").replace(",", ".") || 0;
        const { _aberto, ...limpo } = s;
        const novo = await tenta(() => API.salvarServico({ ...limpo, nome: String(fd.get("nome")).trim() || "Serviço", descricao: String(fd.get("descricao")).trim(),
          preco_min: num(fd.get("preco_min")), preco_max: num(fd.get("preco_max")), recorrente: fd.get("recorrente") === "1", ativo: fd.get("ativo") === "on", sinais }));
        Object.assign(s, novo, { _aberto: false }); toast("Serviço salvo."); desenharServicos();
      };
      $("[data-apagar]", f).onclick = async (e) => {
        if (!confirmarDuplo(e.currentTarget)) return;
        await tenta(() => API.apagarServico(s.id)); E.servicos = E.servicos.filter((x) => x !== s); desenharServicos(); toast("Serviço apagado.");
      };
    });
  }

  // ------------------------------------------------------ nova varredura
  const ultimo = (() => { try { return JSON.parse(localStorage.getItem("faro-ultima")) || {}; } catch { return {}; } })();
  const NV = { modo: "maps", volume: 20, raio: 12 };

  function abrirVarrer() {
    fecharModal();
    const m = document.createElement("div");
    m.className = "modal"; m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true"); m.setAttribute("aria-label", "Nova varredura");
    m.innerHTML = `<div class="veu" data-fechar-modal></div><div class="caixa" id="caixa"></div>`;
    document.body.appendChild(m); document.body.style.overflow = "hidden";
    formVarrer();
  }

  function fecharModal() { clearInterval(E.poll); E.ceuVar?.parar(); E.ceuVar = null; $(".modal")?.remove(); if (!$(".gaveta")) document.body.style.overflow = ""; }

  function formVarrer() {
    const c = $("#caixa"), nichoAtual = ultimo.nicho || NICHOS[0], outro = ultimo.nicho && !NICHOS.includes(ultimo.nicho);
    c.innerHTML = `
      <div class="cab"><div><h2>Nova varredura</h2><p>O Zeus busca as empresas, audita cada site e dá uma voltagem de 0 a 100 pra cada uma.</p></div>
        <button class="fecha" data-fechar-modal aria-label="Fechar">${I.x}</button></div>
      <form id="fVarrer" novalidate>
        <div class="modo" role="group" aria-label="Como buscar">
          <button type="button" data-modo="maps" aria-pressed="${NV.modo === "maps"}"><b>Quem está no mapa</b><span>Busca no Google Maps por nicho e cidade</span></button>
          <button type="button" data-modo="lista" aria-pressed="${NV.modo === "lista"}"><b>Minha lista</b><span>Cole sites que você já tem pra auditar</span></button>
        </div>
        ${NV.modo === "maps" ? `
          <label class="campo"><span>Nicho</span><select class="ent" name="nicho">${NICHOS.map((n) => `<option ${n === nichoAtual ? "selected" : ""}>${n}</option>`).join("")}<option value="__outro" ${outro ? "selected" : ""}>Outro…</option></select></label>
          <label class="campo" id="outroNicho" ${outro ? "" : "hidden"}><span>Qual nicho?</span><input class="ent" name="nicho_outro" value="${outro ? esc(ultimo.nicho) : ""}" placeholder="Ex.: loja de material de construção"></label>
          <div class="linha3">
            <label class="campo"><span>Cidade</span><input class="ent" name="cidade" value="${esc(ultimo.cidade || "Macapá")}" required></label>
            <label class="campo"><span>UF</span><select class="ent" name="uf">${UFS.map((u) => `<option ${u === (ultimo.uf || "AP") ? "selected" : ""}>${u}</option>`).join("")}</select></label>
          </div>
          <div class="duas">
            <div class="campo"><span>Quantas empresas</span><div class="chips">${[20, 40, 60].map((n) => `<button type="button" class="chip" data-vol="${n}" aria-pressed="${NV.volume === n}">${n}</button>`).join("")}</div></div>
            <div class="campo"><span>Raio</span><div class="chips">${[5, 12, 20, 30].map((n) => `<button type="button" class="chip" data-raio-km="${n}" aria-pressed="${NV.raio === n}">${n} km</button>`).join("")}</div></div>
          </div>` : `
          <label class="campo"><span>Sites (um por linha, até 40)</span><textarea class="ent" name="urls" rows="7" placeholder="clinicaexemplo.com.br&#10;www.outraempresa.com.br"></textarea></label>
          <p class="dica">Na lista não vem nota do Google nem telefone, só a auditoria do site.</p>`}
        <p class="erro" id="erroVarrer" aria-live="polite"></p>
        <button class="btn prin" type="submit" style="min-height:52px;font-size:16px">${NV.modo === "maps" ? `Varrer ${esc(ultimo.cidade || "Macapá")}` : "Auditar lista"}</button>
      </form>`;
    const f = $("#fVarrer");
    $$("[data-modo]", c).forEach((b) => b.onclick = () => { NV.modo = b.dataset.modo; formVarrer(); });
    $$("[data-vol]", c).forEach((b) => b.onclick = () => { NV.volume = +b.dataset.vol; $$("[data-vol]", c).forEach((x) => x.setAttribute("aria-pressed", x === b)); });
    $$("[data-raio-km]", c).forEach((b) => b.onclick = () => { NV.raio = +b.dataset.raioKm; $$("[data-raio-km]", c).forEach((x) => x.setAttribute("aria-pressed", x === b)); });
    if (f.nicho) f.nicho.onchange = () => { $("#outroNicho").hidden = f.nicho.value !== "__outro"; if (f.nicho.value === "__outro") f.nicho_outro.focus(); };
    if (f.cidade) f.cidade.oninput = () => { f.querySelector("[type=submit]").textContent = "Varrer " + (f.cidade.value.trim() || "cidade"); };
    f.onsubmit = async (e) => {
      e.preventDefault();
      const err = $("#erroVarrer"), b = f.querySelector("[type=submit]");
      let params;
      if (NV.modo === "maps") {
        const nicho = f.nicho.value === "__outro" ? f.nicho_outro.value.trim() : f.nicho.value, cidade = f.cidade.value.trim();
        if (!nicho || !cidade) { err.textContent = "Diga o nicho e a cidade."; return; }
        params = { modo: "maps", nicho, cidade, uf: f.uf.value, volume: NV.volume, raio_km: NV.raio };
        Object.assign(ultimo, { nicho, cidade, uf: f.uf.value });
        try { localStorage.setItem("faro-ultima", JSON.stringify(ultimo)); } catch { /* ok */ }
      } else {
        const urls = f.urls.value.trim();
        if (!urls) { err.textContent = "Cole pelo menos um site."; return; }
        params = { modo: "lista", urls };
      }
      b.disabled = true; err.textContent = "";
      try { const id = await API.varrer(params); acompanhar(id, params); }
      catch (x) { err.textContent = x.message; b.disabled = false; }
    };
  }

  function hash01(t, sal) {
    let h = 2166136261 ^ sal;
    for (const ch of String(t)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
    return ((h >>> 0) % 10000) / 10000;
  }

  function acompanhar(id, params) {
    const c = $("#caixa");
    c.classList.add("tempestade");
    c.innerHTML = `
      <div class="varrendo">
        <canvas id="ceuVarredura"></canvas>
        <div class="hud">
          <div class="hud-topo">
            <div><h2>${params.modo === "maps" ? `Tempestade sobre ${esc(params.cidade)}` : "Auditando sua lista"}</h2>
              <p>${params.modo === "maps" ? `${esc(params.nicho)}, ${params.volume} empresas num raio de ${params.raio_km} km` : "Pode fechar: a auditoria continua no servidor."}</p></div>
            <button class="fecha" data-fechar-modal aria-label="Fechar">${I.x}</button>
          </div>
          <div class="hud-base">
            <div>
              <p class="etapa-txt" id="etapaTxt" aria-live="polite">Formando a tempestade</p>
              <div class="contadores"><div><b id="cTot">0</b><span>Empresas</span></div><div><b id="cAud">0</b><span>Auditadas</span></div><div class="q"><b id="cQ">0</b><span>Quentes</span></div></div>
            </div>
            <div id="fimVarrer"></div>
          </div>
        </div>
      </div>`;
    E.ceuVar?.parar();
    const ceu = E.ceuVar = Tempestade($("#ceuVarredura"), { ambiente: true, horizonte: 0.38 });
    const vistos = new Set(), fila = [];
    const soltar = setInterval(() => {
      const l = fila.shift(); if (!l) return;
      const t = tempo(l);
      // quentes caem mais perto de quem olha; frias ficam no fundo
      const py = t === "quente" ? 0.4 + hash01(l.id, 2) * 0.32 : t === "morna" ? 0.22 + hash01(l.id, 2) * 0.4 : 0.04 + hash01(l.id, 2) * 0.45;
      ceu.atingir(0.08 + hash01(l.id, 1) * 0.84, py, t, M.nomeCurto(l.nome));
    }, 280);
    const tique = async () => {
      let v; try { v = await API.varredura(id); } catch { return; }
      if (!v) return;
      $("#etapaTxt").textContent = v.status === "erro" ? "Deu erro: " + (v.erro || "") : v.status === "buscando" ? "Procurando no Google Maps" : v.status === "pronta" ? "Tempestade concluída" : v.etapa;
      $("#cTot").textContent = v.total; $("#cAud").textContent = v.auditadas; $("#cQ").textContent = v.quentes;
      try {
        const novos = (await API.leads()).filter((l) => l.varredura_id === id && !vistos.has(l.id));
        novos.forEach((l) => { vistos.add(l.id); fila.push(l); });
      } catch { /* segue */ }
      if (v.status === "pronta" || v.status === "erro") {
        clearInterval(E.poll); setTimeout(() => { clearInterval(soltar); ceu.acalmar(); }, 280 * (fila.length + 2));
        await carregar();
        $("#fimVarrer").innerHTML = v.status === "pronta"
          ? `<button class="btn raio" style="min-height:56px;padding:0 32px;font-size:16px" data-ver-res>${I.raio} Ver ${v.quentes ? (v.quentes === 1 ? "a quente" : `as ${v.quentes} quentes`) : "resultados"}</button>`
          : `<button class="btn" data-tentar>Tentar de novo</button>`;
        const vr = $("[data-ver-res]");
        if (vr) vr.onclick = () => { E.f = { ...E.f, varredura: id, sit: v.quentes ? "quentes" : "todos", etapa: "ativas" }; fecharModal(); location.hash = "#leads"; moldura(); };
        const tn = $("[data-tentar]"); if (tn) tn.onclick = () => { c.classList.remove("tempestade"); ceu.parar(); formVarrer(); };
      }
    };
    clearInterval(E.poll); E.poll = setInterval(tique, 1500); tique();
  }

  // ------------------------------------------------------------- eventos
  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-acao],[data-raio],[data-zap],[data-fechar],[data-fechar-modal]");
    if (!t) return;
    if (t.matches("[data-fechar-modal]")) { fecharModal(); if (rotaAtual() === "varreduras" || rotaAtual() === "leads") moldura(); return; }
    if (t.matches("[data-fechar]")) { fecharGaveta(); return; }
    if (t.dataset.acao === "varrer") { abrirVarrer(); return; }
    if (t.dataset.raio) { if (t.classList.contains("mini") && t.classList.contains("arrastando")) return; abrirRaio(t.dataset.raio, t.dataset.abaIni); return; }
    if (t.dataset.zap) { abrirRaio(t.dataset.zap, "mensagem"); }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if ($(".modal")) fecharModal(); else if ($(".gaveta")) fecharGaveta();
  });
  window.addEventListener("hashchange", () => { fecharGaveta(); if (API_PRONTO) moldura(); window.scrollTo(0, 0); });

  // ------------------------------------------------------------- início
  let API_PRONTO = false;
  async function iniciar() {
    const s = await API.sessao().catch(() => null);
    if (!s) { API_PRONTO = false; return telaEntrada(); }
    raiz.innerHTML = `<div class="carregando">Carregando…</div>`;
    try { await API.preparar(); await carregar(); }
    catch (e) { raiz.innerHTML = `<div class="carregando"><p>${esc(e.message)}</p><button class="btn" onclick="location.reload()">Tentar de novo</button></div>`; return; }
    API_PRONTO = true;
    moldura();
  }
  iniciar();
})();
