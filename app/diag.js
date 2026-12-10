// Cópia em JS do diagnóstico da função do servidor (usada na demonstração).
// O teste testes/paridade_test.ts garante que as duas dão o mesmo resultado.
(function (raiz) {
  const NICHO_AGENDA = /cl[ií]nic|odont|dent|est[ée]tic|sal[aã]o|barbear|pet|veterin|fisio|psic|nutri|academi|pilates|laborat|diagn[oó]st|m[eé]dic|spa|manicure|cabelei|tatu|consult|advoc|oficina/i;

  function celular(tel) {
    const d = String(tel || "").replace(/\D/g, "").replace(/^55(?=\d{10,11}$)/, "");
    return d.length === 11 && d[2] === "9";
  }

  function diagnosticar(e, f) {
    const s = new Set(), provas = [];
    const av = e.avaliacoes || 0, nota = e.nota_google ?? e.nota ?? 0;
    let situacao = "ok", necessidade = 0;
    if (!f || !f.url) {
      s.add("SEM_SITE"); situacao = "sem_site"; necessidade = 42;
      provas.push("Não tem site cadastrado no Google Maps");
    } else if (f.rede_social) {
      s.add("SO_REDE_SOCIAL"); situacao = "so_rede"; necessidade = 38;
      provas.push(`O "site" no Google é só um link de ${f.rede_social}`);
    } else if (f.erro) {
      s.add("SITE_FORA_DO_AR"); situacao = "fora_do_ar"; necessidade = 46;
      provas.push(`O site cadastrado não abre: ${f.erro}`);
    } else {
      const prob = [];
      if (!f.https) { s.add("SEM_HTTPS"); prob.push("Sem cadeado de segurança (aparece \"não seguro\")"); }
      if (!f.mobile) { s.add("SEM_MOBILE"); prob.push("Não é adaptado para celular"); }
      if (!f.whatsapp) { s.add("SEM_WHATSAPP"); prob.push("Não tem botão de WhatsApp"); }
      if (f.ano && f.ano <= new Date().getFullYear() - 3) { s.add("SITE_DESATUALIZADO"); prob.push(`Rodapé parado em ${f.ano}`); }
      if ((f.ms || 0) > 4500) { s.add("SITE_LENTO"); prob.push(`Demorou ${(f.ms / 1000).toFixed(1)}s para carregar`); }
      if (!f.formulario) s.add("SEM_FORMULARIO");
      const pesados = prob.length;
      if (pesados >= 2) { situacao = "refazer"; necessidade = Math.min(36, 14 + pesados * 6); }
      else necessidade = 4 + pesados * 5;
      provas.push(...prob);
    }
    const temSite = situacao === "ok" || situacao === "refazer";
    if (temSite) {
    if (!f?.agendamento) s.add("SEM_AGENDAMENTO");
    if (!f?.pixel_meta) { s.add("SEM_PIXEL"); provas.push("Sem Pixel da Meta: não mede nem anuncia direito no Instagram"); }
    if (!f?.google_ads) s.add("SEM_GOOGLE_ADS");
    if (!f?.analytics) s.add("SEM_ANALYTICS");
  }
  if (temSite && f?.pixel_meta) provas.push("Tem Pixel da Meta: já investe ou já investiu em anúncio");
    let autoridade = av >= 200 ? 24 : av >= 100 ? 20 : av >= 50 ? 15 : av >= 20 ? 9 : av >= 5 ? 4 : 0;
    autoridade += nota >= 4.6 ? 8 : nota >= 4.2 ? 5 : nota >= 3.8 ? 2 : 0;
    if (av >= 50 && nota >= 4.4) { s.add("BOA_REPUTACAO"); provas.push(`${nota.toFixed(1).replace(".", ",")}★ com ${av} avaliações no Google`); }
    if (av >= 100) s.add("MUITAS_AVALIACOES");
    if (NICHO_AGENDA.test(`${e.nicho || ""} ${e.categoria || ""} ${e.nome}`)) s.add("NICHO_AGENDA");
    const contato = !e.telefone ? -12 : celular(e.telefone) ? 8 : 4;
    if (!e.telefone) provas.push("Sem telefone no Google");
    const score = Math.max(0, Math.min(100, Math.round(necessidade + autoridade + contato)));
    return { sinais: [...s], situacao, score, provas };
  }

  const api = { diagnosticar, celular };
  if (typeof module !== "undefined") module.exports = api; else raiz.Diag = api;
})(this);
