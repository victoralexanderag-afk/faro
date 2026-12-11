// Camada de dados. Dois modos: Supabase (real) e demonstração (fica no navegador).
(function () {
  const C = window.FARO || {};
  const demo = /[?&]demo\b/.test(location.search) || !C.url;

  // ------------------------------------------------------------- Supabase --
  function real() {
    const sb = window.supabase.createClient(C.url, C.chave, { auth: { persistSession: true, storageKey: "faro-sessao" } });
    const ok = ({ data, error }) => { if (error) throw new Error(traduz(error.message)); return data; };
    return {
      demo: false,
      async sessao() { const { data } = await sb.auth.getSession(); return data.session; },
      async entrar(email, senha) { ok(await sb.auth.signInWithPassword({ email, password: senha })); },
      async sair() { await sb.auth.signOut(); },
      async preparar() { return ok(await sb.rpc("primeiro_acesso")); },
      async org() { return ok(await sb.from("orgs").select("*").limit(1).single()); },
      async salvarOrg(id, p) { ok(await sb.from("orgs").update(p).eq("id", id)); },
      async leads() { return ok(await sb.from("leads").select("*").order("score", { ascending: false }).limit(2000)); },
      async salvarLead(id, p) { return ok(await sb.from("leads").update(p).eq("id", id).select().single()); },
      async apagarLeads(ids) { ok(await sb.from("leads").delete().in("id", ids)); },
      async evento(lead_id, tipo, texto) { ok(await sb.from("eventos").insert({ lead_id, tipo, texto: texto || "" })); },
      async eventos(lead_id) { return ok(await sb.from("eventos").select("*").eq("lead_id", lead_id).order("criado", { ascending: false }).limit(50)); },
      async contatosHoje() { return ok(await sb.rpc("contatos_hoje")); },
      async servicos() { return ok(await sb.from("servicos").select("*").order("ordem")); },
      async salvarServico(s) {
        const { id, org_id, criado, ...p } = s;
        return id ? ok(await sb.from("servicos").update(p).eq("id", id).select().single())
                  : ok(await sb.from("servicos").insert(p).select().single());
      },
      async apagarServico(id) { ok(await sb.from("servicos").delete().eq("id", id)); },
      async cacadas() { return ok(await sb.from("cacadas").select("*").order("criado")); },
      async salvarCacada(c) {
        const { id, org_id, criado, ...p } = c;
        return id ? ok(await sb.from("cacadas").update(p).eq("id", id).select().single()) : ok(await sb.from("cacadas").insert(p).select().single());
      },
      async apagarCacada(id) { ok(await sb.from("cacadas").delete().eq("id", id)); },
      async usoHoje() { return ok(await sb.rpc("uso_hoje")); },
      async previas() { return ok(await sb.from("previas").select("slug,lead_id,vistas,vista_em").limit(5000)); },
      async criarPrevia(lead_id, dados) { return ok(await sb.from("previas").insert({ slug: codigoPrevia(), lead_id, dados }).select("slug,lead_id,vistas,vista_em").single()); },
      async varreduras() { return ok(await sb.from("varreduras").select("*").order("criado", { ascending: false }).limit(100)); },
      async varredura(id) { return ok(await sb.from("varreduras").select("*").eq("id", id).single()); },
      async varrer(params) {
        const { data, error } = await sb.functions.invoke("varrer", { body: params });
        if (error) {
          let msg = error.message;
          try { const j = await error.context.json(); msg = j.erro || msg; } catch { /* sem corpo */ }
          throw new Error(traduz(msg));
        }
        if (data?.erro) throw new Error(data.erro);
        return data.varredura;
      },
    };
  }

  // O que vai pra página de prévia: só dado público que veio do Google
  function dadosPrevia(l) {
    return { nome: l.nome, categoria: l.categoria || "", nicho: l.nicho || "", cidade: l.cidade || "", uf: l.uf || "", endereco: l.endereco || "",
      telefone: l.telefone || "", nota: l.nota_google ?? null, avaliacoes: l.avaliacoes || 0, maps_url: l.maps_url || "", site: l.site || "", situacao: l.situacao };
  }
  window.dadosPrevia = dadosPrevia;

  function codigoPrevia() {
    const a = "abcdefghjkmnpqrstuvwxyz23456789";
    return Array.from(crypto.getRandomValues(new Uint8Array(9)), (b) => a[b % a.length]).join("");
  }

  function traduz(m) {
    m = String(m || "");
    if (/Invalid login credentials/i.test(m)) return "E-mail ou senha não conferem.";
    if (/Email not confirmed/i.test(m)) return "Confirme o e-mail antes de entrar.";
    if (/Failed to fetch|NetworkError|Failed to send/i.test(m)) return "Sem conexão com o servidor. Tente de novo.";
    if (/JWT|expired/i.test(m)) return "Sua sessão expirou. Entre de novo.";
    return m;
  }

  // -------------------------------------------------------- Demonstração --
  function demonstracao() {
    const K = "faro-demo";
    const uid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2));
    const agora = () => new Date().toISOString();
    let db = ler();
    function ler() { try { return JSON.parse(localStorage.getItem(K)) || null; } catch { return null; } }
    function grava() { try { localStorage.setItem(K, JSON.stringify(db)); } catch { /* sem espaço */ } }
    function novo() {
      return {
        sessao: null,
        org: { id: "org-demo", nome: "Minha agência", meta_diaria: 5, assinatura: "o Victor" },
        servicos: SERVICOS_PADRAO.map((s, i) => ({ ...s, id: uid(), ativo: true, ordem: i + 1 })),
        leads: [], varreduras: [], eventos: [], cacadas: [], previas: [],
      };
    }
    if (!db) db = novo();
    db.cacadas = db.cacadas || []; db.previas = db.previas || [];
    const espera = (ms) => new Promise((r) => setTimeout(r, ms));

    return {
      demo: true,
      async sessao() { return db.sessao; },
      async entrar(email) { db.sessao = { user: { email: email || "demo@zeus" } }; grava(); },
      async sair() { db.sessao = null; grava(); },
      async preparar() { return db.org.id; },
      async org() { return db.org; },
      async salvarOrg(id, p) { Object.assign(db.org, p); grava(); },
      async leads() { return [...db.leads].sort((a, b) => b.score - a.score); },
      async salvarLead(id, p) { const l = db.leads.find((x) => x.id === id); Object.assign(l, p, { atualizado: agora() }); grava(); return l; },
      async apagarLeads(ids) { db.leads = db.leads.filter((l) => !ids.includes(l.id)); grava(); },
      async evento(lead_id, tipo, texto) { db.eventos.push({ id: uid(), lead_id, tipo, texto: texto || "", criado: agora() }); grava(); },
      async eventos(lead_id) { return db.eventos.filter((e) => e.lead_id === lead_id).reverse(); },
      async contatosHoje() {
        const d = new Date().toDateString();
        return db.eventos.filter((e) => e.tipo === "whatsapp" && new Date(e.criado).toDateString() === d).length;
      },
      async servicos() { return [...db.servicos].sort((a, b) => a.ordem - b.ordem); },
      async salvarServico(s) {
        if (s.id) { const x = db.servicos.find((y) => y.id === s.id); Object.assign(x, s); grava(); return x; }
        const x = { ...s, id: uid(), ordem: db.servicos.length + 1 }; db.servicos.push(x); grava(); return x;
      },
      async apagarServico(id) { db.servicos = db.servicos.filter((s) => s.id !== id); grava(); },
      async cacadas() { return db.cacadas.map((c) => ({ ...c })); },
      async salvarCacada(c) {
        if (c.id) { const x = db.cacadas.find((y) => y.id === c.id); Object.assign(x, c); grava(); return { ...x }; }
        const x = { indice: 0, feitas_hoje: 0, ultimo_status: "", ativa: true, ...c, id: uid(), criado: agora() }; db.cacadas.push(x); grava(); return { ...x };
      },
      async apagarCacada(id) { db.cacadas = db.cacadas.filter((c) => c.id !== id); grava(); },
      async usoHoje() { return 0; },
      async previas() { return db.previas.map(({ dados, ...r }) => r); },
      async criarPrevia(lead_id, dados) { const x = { slug: codigoPrevia(), lead_id, dados, vistas: 0, criado: agora() }; db.previas.push(x); grava(); const { dados: _, ...r } = x; return r; },
      async varreduras() { return [...db.varreduras].reverse(); },
      async varredura(id) { return db.varreduras.find((v) => v.id === id); },
      async varrer(p) {
        const lista = p.modo === "lista";
        const v = { id: uid(), nicho: lista ? "Minha lista" : p.nicho, cidade: lista ? "—" : p.cidade, uf: p.uf || "", raio_km: p.raio_km, volume: +p.volume || 20,
          status: "buscando", etapa: "Procurando no Google Maps", total: 0, auditadas: 0, quentes: 0, criado: agora() };
        db.varreduras.push(v); grava();
        (async () => {
          await espera(1400);
          const empresas = lista ? listaDemo(p.urls) : gerar(p.nicho, p.cidade, p.uf, v.volume);
          Object.assign(v, { status: "auditando", total: empresas.length, etapa: `Auditando ${empresas.length} empresas` }); grava();
          for (const e of empresas) {
            await espera(160 + Math.random() * 220);
            const d = window.Diag.diagnosticar(e, e._fatos);
            const lead = { ...e, id: uid(), varredura_id: v.id, nicho: v.nicho, cidade: lista ? "" : p.cidade, uf: p.uf || "",
              auditoria: { ...(e._fatos || {}), provas: d.provas, em: agora() }, sinais: d.sinais, situacao: d.situacao, score: d.score,
              etapa: "nova", valor: null, notas: "", criado: agora(), atualizado: agora() };
            delete lead._fatos;
            const i = db.leads.findIndex((l) => l.place_id === lead.place_id);
            if (i >= 0) db.leads[i] = { ...db.leads[i], ...lead, id: db.leads[i].id, etapa: db.leads[i].etapa, notas: db.leads[i].notas };
            else db.leads.push(lead);
            const salvo = i >= 0 ? db.leads[i] : lead;
            if (d.score >= 70 && d.situacao !== "ok" && !db.previas.some((x) => x.lead_id === salvo.id))
              db.previas.push({ slug: codigoPrevia(), lead_id: salvo.id, vistas: 0, criado: agora(), dados: dadosPrevia(salvo) });
            v.auditadas++; if (d.score >= 70) v.quentes++;
            v.etapa = `Auditando: ${v.auditadas} de ${v.total}`; grava();
          }
          Object.assign(v, { status: "pronta", etapa: "Pronta", concluido: agora() }); grava();
        })();
        return v.id;
      },
      limpar() { db = novo(); grava(); },
    };
  }

  const SERVICOS_PADRAO = [
    { nome: "Site profissional", descricao: "Site completo, rápido no celular, com WhatsApp e mapa.", preco_min: 1500, preco_max: 3500, recorrente: false,
      sinais: { SEM_SITE: 3, SO_REDE_SOCIAL: 3, SITE_FORA_DO_AR: 3, SITE_DESATUALIZADO: 2, SEM_MOBILE: 2, SITE_LENTO: 1, SEM_HTTPS: 1 } },
    { nome: "Landing page de conversão", descricao: "Uma página focada em transformar visita em conversa no WhatsApp.", preco_min: 800, preco_max: 1800, recorrente: false,
      sinais: { SEM_SITE: 2, SO_REDE_SOCIAL: 2, SEM_WHATSAPP: 2, SEM_FORMULARIO: 1, BOA_REPUTACAO: 1 } },
    { nome: "Gestão de tráfego pago", descricao: "Campanhas no Google e no Instagram trazendo clientes todo mês.", preco_min: 900, preco_max: 2500, recorrente: true,
      sinais: { SEM_PIXEL: 1, SEM_GOOGLE_ADS: 1, BOA_REPUTACAO: 2, MUITAS_AVALIACOES: 2 } },
    { nome: "Agendamento online", descricao: "Cliente marca horário sozinho, direto do site ou do Google.", preco_min: 600, preco_max: 1500, recorrente: false,
      sinais: { SEM_AGENDAMENTO: 3, NICHO_AGENDA: 2 } },
    { nome: "Rastreamento e pixel", descricao: "Pixel da Meta, tag do Google e conversões medidas direito.", preco_min: 400, preco_max: 900, recorrente: false,
      sinais: { SEM_PIXEL: 2, SEM_ANALYTICS: 1 } },
    { nome: "Botão e atendimento WhatsApp", descricao: "Botão flutuante, mensagem pronta e link no Google.", preco_min: 200, preco_max: 600, recorrente: false,
      sinais: { SEM_WHATSAPP: 3 } },
  ];

  // Gerador de empresas fictícias para a demonstração (nomes inventados).
  function gerar(nicho, cidade, uf, n) {
    let semente = [...(nicho + cidade)].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) >>> 0;
    const r = () => ((semente = (semente * 1664525 + 1013904223) >>> 0) / 2 ** 32);
    const pega = (a) => a[Math.floor(r() * a.length)];
    const base = String(nicho || "Empresa").split(/ e |,/)[0].trim();
    const tipos = /pet|veterin/i.test(base) ? ["Pet Shop", "Clínica Veterinária", "Espaço Pet", "Banho & Tosa"]
      : /odont|dent/i.test(base) ? ["Odontologia", "Clínica Odontológica", "Sorriso", "Instituto Dental"]
      : /est[ée]tic|sal[aã]o|beleza/i.test(base) ? ["Studio", "Espaço", "Salão", "Estética"]
      : /advoc/i.test(base) ? ["Advocacia", "Escritório", "Advogados Associados"]
      : /cl[ií]nic|m[eé]dic|sa[uú]de|diagn/i.test(base) ? ["Clínica", "Centro Médico", "Instituto", "Policlínica"]
      : [base, "Grupo", "Casa", "Espaço"];
    const nomes = ["Equinócio", "Bem Viver", "Laguinho", "Santa Rita", "Trem", "Buritizal", "Meio do Mundo", "Fortaleza", "Amazônia", "São José",
      "Vida Plena", "Pacoval", "Rio Mar", "Açaí", "Zerão", "Beira Rio", "Jesus de Nazaré", "Norte", "Integrada", "Popular", "Família", "Central",
      "Pérola", "Tucuju", "Curiaú", "Marco Zero", "Igarapé", "Castanheira", "Boa Esperança", "Perpétuo Socorro"];
    const ruas = ["Av. FAB", "Rua Leopoldo Machado", "Av. Padre Júlio", "Rua Hamilton Silva", "Av. Mendonça Furtado", "Rua Jovino Dinoá", "Av. Iracema Carvão Nunes", "Rua Tiradentes"];
    const usados = new Set(), out = [];
    for (let i = 0; i < n; i++) {
      let nome; do { nome = `${pega(tipos)} ${pega(nomes)}`; } while (usados.has(nome) && usados.size < 200);
      usados.add(nome);
      const av = Math.floor(r() ** 2 * 260), nota = av ? Math.round((3.3 + r() * 1.7) * 10) / 10 : null;
      const tel = r() < 0.9 ? `(96) ${r() < 0.8 ? "9" + (9100 + Math.floor(r() * 899)) : 3200 + Math.floor(r() * 99)}-${1000 + Math.floor(r() * 8999)}` : "";
      const slug = nome.toLowerCase().normalize("NFD").replace(/[^\w ]/g, "").replace(/ /g, "");
      const tipo = r();
      let site = "", fatos = null;
      if (tipo < 0.38) { /* sem site */ }
      else if (tipo < 0.5) { site = `https://instagram.com/${slug}`; fatos = { url: site, rede_social: "Instagram" }; }
      else if (tipo < 0.6) { site = `http://${slug}.com.br`; fatos = { url: site, erro: pega(["Endereço não existe (erro de DNS)", "HTTP 500", "Demorou demais para abrir"]) }; }
      else {
        site = `${r() < 0.6 ? "https" : "http"}://www.${slug}.com.br`;
        const bom = r() < 0.45;
        fatos = { url: site, final: site, status: 200, ms: bom ? 800 + Math.floor(r() * 1500) : 2000 + Math.floor(r() * 6000),
          https: site.startsWith("https"), mobile: bom || r() < 0.5, whatsapp: bom || r() < 0.3, formulario: r() < 0.5, agendamento: r() < 0.3,
          pixel_meta: bom && r() < 0.6, google_ads: bom && r() < 0.3, analytics: r() < 0.5, ano: bom ? 2026 : 2016 + Math.floor(r() * 8),
          plataforma: pega(["WordPress", "Wix", "", ""]), titulo: nome };
      }
      out.push({ place_id: `demo:${slug}`, nome, categoria: base, endereco: `${pega(ruas)}, ${100 + Math.floor(r() * 2800)} - ${cidade || "Macapá"} - ${uf || "AP"}`,
        telefone: tel, site, maps_url: "https://www.google.com/maps/search/" + encodeURIComponent(nome + " " + (cidade || "")),
        nota_google: nota, avaliacoes: av, _fatos: fatos });
    }
    return out;
  }

  function listaDemo(urls) {
    return String(urls || "").split(/[\s,;]+/).filter((u) => /\.[a-z]{2,}/i.test(u)).slice(0, 40).map((u, i) => {
      const host = u.replace(/^https?:\/\/(www\.)?/, "").split("/")[0];
      return { place_id: "url:" + host, nome: host, categoria: "", endereco: "", telefone: "", site: u, maps_url: "", nota_google: null, avaliacoes: 0,
        _fatos: { url: u, final: u, status: 200, ms: 1200 + i * 700, https: /^https/.test(u), mobile: i % 2 === 0, whatsapp: i % 3 === 0, formulario: false, agendamento: false, pixel_meta: false, google_ads: false, analytics: i % 2 === 1, ano: 2019 } };
    });
  }

  window.API = demo ? demonstracao() : real();
  window.API.SERVICOS_PADRAO = SERVICOS_PADRAO;
})();
