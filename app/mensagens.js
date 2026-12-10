// Mensagens de abordagem, encaixe de serviços e WhatsApp. Sem dependências.
(function (raiz) {
  const SINAIS = {
    SEM_SITE: "Não tem site", SO_REDE_SOCIAL: "Site é só rede social", SITE_FORA_DO_AR: "Site fora do ar",
    SEM_HTTPS: "Sem cadeado (https)", SEM_MOBILE: "Ruim no celular", SEM_WHATSAPP: "Sem botão de WhatsApp",
    SEM_FORMULARIO: "Sem formulário", SEM_AGENDAMENTO: "Sem agendamento online", SEM_PIXEL: "Sem Pixel da Meta",
    SEM_GOOGLE_ADS: "Sem tag do Google Ads", SEM_ANALYTICS: "Sem Analytics", SITE_DESATUALIZADO: "Site desatualizado",
    SITE_LENTO: "Site lento", BOA_REPUTACAO: "Boa reputação no Google", MUITAS_AVALIACOES: "Muitas avaliações",
    NICHO_AGENDA: "Nicho que vive de agenda",
  };

  const SITUACAO = {
    sem_site: { rotulo: "Sem site", cor: "quente" },
    so_rede: { rotulo: "Só rede social", cor: "quente" },
    fora_do_ar: { rotulo: "Site fora do ar", cor: "alerta" },
    refazer: { rotulo: "Site pra refazer", cor: "morna" },
    ok: { rotulo: "Site ok", cor: "fria" },
  };

  const CONTEXTO = new Set(["BOA_REPUTACAO", "MUITAS_AVALIACOES", "NICHO_AGENDA"]);

  function temperatura(score) { return score >= 70 ? "quente" : score >= 50 ? "morna" : "fria"; }

  function encaixes(lead, servicos) {
    const tem = new Set(lead.sinais || []);
    return (servicos || []).filter((s) => s.ativo !== false).map((s) => {
      const pesos = Object.entries(s.sinais || {});
      const bate = pesos.filter(([k]) => tem.has(k));
      // Problema real vale 30 por ponto de peso; contexto (reputação, nicho) vale 10.
      const pct = Math.min(100, bate.reduce((a, [k, p]) => a + (+p || 0) * (CONTEXTO.has(k) ? 10 : 30), 0));
      return { servico: s, pct, motivos: bate.map(([k]) => SINAIS[k] || k) };
    }).sort((a, b) => b.pct - a.pct);
  }

  function valorEstimado(lead, servicos) {
    if (lead.valor != null && lead.valor !== "") return +lead.valor;
    const e = encaixes(lead, servicos)[0];
    if (!e || e.pct < 50) return 0;
    return Math.round(((+e.servico.preco_min || 0) + (+e.servico.preco_max || 0)) / 2);
  }

  function digitos(tel) { return String(tel || "").replace(/\D/g, ""); }
  function ehCelular(tel) {
    const d = digitos(tel).replace(/^55(?=\d{10,11}$)/, "");
    return d.length === 11 && d[2] === "9";
  }
  function linkWhats(tel, texto) {
    let d = digitos(tel);
    if (!d) return "";
    if (d.length <= 11) d = "55" + d;
    return "https://wa.me/" + d + (texto ? "?text=" + encodeURIComponent(texto) : "");
  }

  function saudacao(agora) {
    const h = (agora || new Date()).getHours();
    return h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
  }

  function dominio(u) {
    try { return new URL(/^https?:/.test(u) ? u : "http://" + u).hostname.replace(/^www\./, ""); } catch { return u || ""; }
  }

  function nomeCurto(nome) {
    return String(nome || "").split(/\s[-|–—]\s|\s\|\s/)[0].trim();
  }

  function problemas(lead) {
    const s = new Set(lead.sinais || []);
    const out = [];
    if (s.has("SEM_MOBILE")) out.push("ele não se ajusta no celular");
    if (s.has("SEM_HTTPS")) out.push("aparece como \"não seguro\" no navegador");
    if (s.has("SEM_WHATSAPP")) out.push("não tem um botão de WhatsApp pra pessoa chamar");
    if (s.has("SITE_LENTO")) out.push("ele demora pra abrir");
    if (s.has("SITE_DESATUALIZADO")) out.push("ele parece desatualizado");
    return out;
  }

  function juntar(lista) {
    return lista.length <= 1 ? (lista[0] || "") : lista.slice(0, -1).join(", ") + " e " + lista[lista.length - 1];
  }

  function gancho(lead) {
    const n = nomeCurto(lead.nome);
    const a = lead.auditoria || {};
    const d = dominio(lead.site);
    switch (lead.situacao) {
      case "sem_site": return { achei: `procurei a ${n} no Google e vi que vocês ainda não têm um site`, fato: `vocês ainda não têm um site` };
      case "so_rede": return { achei: `vi que o site de vocês no Google leva direto pro ${a.rede_social || "Instagram"}`, fato: `o site de vocês no Google leva direto pro ${a.rede_social || "Instagram"}` };
      case "fora_do_ar": return { achei: `tentei abrir o site de vocês (${d}) e ele não está abrindo`, fato: `o site de vocês (${d}) não está abrindo` };
      case "refazer": {
        const p = juntar(problemas(lead).slice(0, 2)) || "dá pra melhorar bastante";
        return { achei: `entrei no site de vocês e reparei que ${p}`, fato: `o site de vocês tem um problema sério: ${p}` };
      }
      default: return (lead.sinais || []).includes("SEM_PIXEL")
        ? { achei: `vi que o site de vocês está no ar, mas não tem nada medindo de onde vêm os clientes`, fato: `o site de vocês não tem nada medindo de onde vêm os clientes` }
        : { achei: `vi que o site de vocês está no ar e bem cuidado`, fato: `o site de vocês está bem cuidado, mas pouca gente chega nele` };
    }
  }

  function impacto(lead) {
    const nicho = String(lead.nicho || lead.categoria || "o que vocês fazem").toLowerCase().split(/ e |,/)[0];
    switch (lead.situacao) {
      case "sem_site": case "so_rede": return `Hoje quem pesquisa por ${nicho} em ${lead.cidade || "na cidade"} acaba caindo no site de outra empresa.`;
      case "fora_do_ar": return `Toda pessoa que clica no link pelo Google está dando de cara com erro, e acaba ligando pra outro lugar.`;
      case "refazer": return `Mais da metade das visitas vem do celular, então isso faz muita gente desistir antes de chamar.`;
      default: return `Dá pra transformar esse site em uma máquina de chamar cliente no WhatsApp com anúncio bem feito.`;
    }
  }

  function elogio(lead) {
    const av = +lead.avaliacoes || 0, nota = +lead.nota_google || 0;
    if (av >= 20 && nota >= 4.2) return `${String(nota.toFixed(1)).replace(".", ",")} estrelas com ${av} avaliações é coisa rara`;
    if (av >= 20) return `${av} avaliações mostram que muita gente já passou por aí`;
    return `o trabalho de vocês chama atenção`;
  }

  function oferta(lead, servicos) {
    const e = encaixes(lead, servicos)[0];
    const nome = e && e.pct >= 40 ? e.servico.nome.toLowerCase() : "";
    if (lead.situacao === "ok") return "uma campanha de anúncios simples pra encher a agenda";
    if (/landing/.test(nome)) return "uma página simples que leva direto pro WhatsApp de vocês";
    if (lead.situacao === "fora_do_ar") return "um site novo no ar em poucos dias";
    return "um site rápido, bonito no celular e com botão direto pro WhatsApp";
  }

  const TONS = ["consultivo", "direto", "elogio", "curto"];
  const ROTULO_TOM = { consultivo: "Consultivo", direto: "Direto", elogio: "Fama no Google", curto: "Curtinho" };

  function mensagem(lead, tom, variante, ctx) {
    ctx = ctx || {};
    const quem = ctx.assinatura ? `Aqui é ${ctx.assinatura}${ctx.agencia ? `, da ${ctx.agencia}` : ""}.` : "";
    const oi = `${saudacao(ctx.agora)}! Tudo bem?`;
    const { achei, fato } = gancho(lead);
    const imp = impacto(lead), of = oferta(lead, ctx.servicos), el = elogio(lead), n = nomeCurto(lead.nome);
    const A = achei.charAt(0).toUpperCase() + achei.slice(1);
    const v = (variante || 0) % 2;
    const t = {
      consultivo: [
        `${oi} ${quem}\n\n${A}. ${imp}\n\nEu trabalho justamente com isso: ${of}. Posso te mostrar como ficaria pra ${n}, sem compromisso?`,
        `${oi} ${quem}\n\nEstava pesquisando empresas aqui da região e vi que ${fato}. ${imp}\n\nTenho uma ideia de como resolver isso com ${of}. Faz sentido eu te explicar em 2 minutos?`,
      ],
      direto: [
        `${oi} ${quem}\n\n${A}. Eu faço ${of}, com entrega em poucos dias.\n\nQuer que eu te mande uma prévia de como ficaria?`,
        `${oi} ${quem}\n\nVou direto ao ponto: ${fato}, e isso está fazendo vocês perderem cliente.\n\nResolvo com ${of}. Te mando o valor?`,
      ],
      elogio: [
        `${oi} ${quem}\n\nPrimeiro, parabéns: ${el}. Por isso mesmo me chamou atenção que ${fato}.\n\nCom ${of}, essa fama vira cliente chamando no WhatsApp. Posso te mostrar uma ideia?`,
        `${oi} ${quem}\n\nVi a ${n} no Google: ${el}! Só que ${fato}, e muita gente que vê essas avaliações não acha como chamar vocês.\n\nPosso te mandar uma sugestão?`,
      ],
      curto: [
        `${oi} ${A}. Faço ${of}. Posso te mandar uma prévia?`,
        `${oi} ${quem} ${A}. Quer ver uma ideia rápida de como resolver?`,
      ],
    };
    return (t[tom] || t.consultivo)[v].replace(/ {2,}/g, " ").replace(/ \n/g, "\n").trim();
  }

  const api = { SINAIS, SITUACAO, TONS, ROTULO_TOM, temperatura, encaixes, valorEstimado, ehCelular, linkWhats, mensagem, dominio, nomeCurto };
  if (typeof module !== "undefined") module.exports = api; else raiz.Msg = api;
})(this);
