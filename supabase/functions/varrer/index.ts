// Faro — função "varrer": busca empresas no Google Maps, audita os sites e dá nota.
// Arquivo único para poder colar no editor de Edge Functions do Supabase.
// Segredo necessário: GOOGLE_MAPS_KEY (Places API New). SUPABASE_URL e
// SUPABASE_SERVICE_ROLE_KEY já existem em toda Edge Function.

import { createClient } from "npm:@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const UA = "Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Mobile Safari/537.36";

// ---------------------------------------------------------------------------
// Auditoria do site (pura: recebe o resultado do fetch, devolve fatos)
// ---------------------------------------------------------------------------
export type Fatos = {
  url: string; final?: string; status?: number; ms?: number; erro?: string;
  rede_social?: string; https?: boolean; mobile?: boolean; whatsapp?: boolean;
  formulario?: boolean; agendamento?: boolean; pixel_meta?: boolean; google_ads?: boolean;
  analytics?: boolean; plataforma?: string; ano?: number; titulo?: string; bytes?: number;
};

const REDES: [RegExp, string][] = [
  [/(^|\.)instagram\.com$/, "Instagram"], [/(^|\.)facebook\.com$|(^|\.)fb\.com$/, "Facebook"],
  [/(^|\.)linktr\.ee$|(^|\.)linkin\.bio$|(^|\.)beacons\.ai$/, "Linktree"],
  [/(^|\.)wa\.me$|(^|\.)whatsapp\.com$/, "WhatsApp"], [/(^|\.)tiktok\.com$/, "TikTok"],
  [/(^|\.)ifood\.com\.br$/, "iFood"], [/(^|\.)doctoralia\.com\.br$/, "Doctoralia"],
  [/(^|\.)google\.com$|(^|\.)business\.site$|(^|\.)g\.page$/, "Perfil do Google"],
];

export function redeSocial(url: string): string | undefined {
  try {
    const h = new URL(normalizaUrl(url)).hostname.toLowerCase();
    for (const [re, nome] of REDES) if (re.test(h)) return nome;
  } catch { /* url ruim */ }
  return undefined;
}

export function normalizaUrl(u: string): string {
  u = (u || "").trim();
  if (!u) return "";
  if (!/^https?:\/\//i.test(u)) u = "http://" + u;
  return u;
}

export function lerHtml(html: string, final: string): Partial<Fatos> {
  const h = html.toLowerCase();
  const anoAtual = new Date().getFullYear();
  const anos = [...h.matchAll(/(?:©|&copy;|copyright)[^<]{0,40}?((?:19|20)\d{2})(?:\s*[-–]\s*((?:19|20)\d{2}))?/g)]
    .map((m) => +(m[2] || m[1])).filter((a) => a <= anoAtual);
  const plat = /wp-content|wp-includes/.test(h) ? "WordPress" : /wix\.com|wixstatic/.test(h) ? "Wix"
    : /cdn\.shopify|shopify/.test(h) ? "Shopify" : /squarespace/.test(h) ? "Squarespace"
    : /webflow/.test(h) ? "Webflow" : /nuvemshop|lojaintegrada/.test(h) ? "Loja virtual" : "";
  const titulo = (html.match(/<title[^>]*>([^<]{1,140})/i)?.[1] || "").replace(/\s+/g, " ").trim();
  return {
    https: final.startsWith("https://"),
    mobile: /<meta[^>]+name=["']?viewport/.test(h),
    whatsapp: /wa\.me\/|api\.whatsapp\.com|whatsapp:\/\/|web\.whatsapp\.com|wa\.link\//.test(h),
    formulario: /<form[\s\S]{0,4000}?(type=["']?(email|tel)|name=["']?(email|telefone|phone|nome))/.test(h) || /wpcf7|elementor-form|forms\.gle|typeform|jotform|rdstation/.test(h),
    agendamento: /agend(e|ar|amento)|marcar (consulta|horário|horario)|calendly|doctoralia|simples ?agenda|trinks|booksy|agendor|appbarber|feegow|book now|reserv(e|ar)/.test(h),
    pixel_meta: /connect\.facebook\.net\/[^"']*fbevents|fbq\(\s*['"]init/.test(h),
    google_ads: /googleadservices|gtag\(\s*['"]config['"]\s*,\s*['"]aw-|['"]aw-\d{6,}/.test(h),
    analytics: /googletagmanager\.com|google-analytics\.com|gtag\(\s*['"]config['"]\s*,\s*['"]g-/.test(h),
    plataforma: plat,
    ano: anos.length ? Math.max(...anos) : undefined,
    titulo,
    bytes: html.length,
  };
}

export async function auditarSite(url: string, fetcher: typeof fetch = fetch, limiteMs = 9000): Promise<Fatos> {
  const alvo = normalizaUrl(url);
  const f: Fatos = { url: alvo };
  if (!alvo) return f;
  const rede = redeSocial(alvo);
  if (rede) { f.rede_social = rede; return f; }
  const t0 = Date.now();
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), limiteMs);
  try {
    const r = await fetcher(alvo, { redirect: "follow", signal: ctrl.signal, headers: { "user-agent": UA, "accept": "text/html,*/*" } });
    f.status = r.status;
    f.final = r.url || alvo;
    const rede2 = redeSocial(f.final);
    if (rede2) { f.rede_social = rede2; await r.body?.cancel(); return f; }
    const txt = (await r.text()).slice(0, 1_500_000);
    f.ms = Date.now() - t0;
    if (r.status >= 400) { f.erro = `HTTP ${r.status}`; return f; }
    Object.assign(f, lerHtml(txt, f.final));
  } catch (e) {
    const m = String((e as Error)?.message || e);
    f.erro = ctrl.signal.aborted ? "Demorou demais para abrir"
      : /dns|lookup|name|resolve|ENOTFOUND/i.test(m) ? "Endereço não existe (erro de DNS)"
      : /certificate|ssl|tls/i.test(m) ? "Certificado de segurança inválido"
      : "Não conectou";
    f.ms = Date.now() - t0;
  } finally { clearTimeout(timer); }
  return f;
}

// ---------------------------------------------------------------------------
// Diagnóstico: sinais, situação, nota e provas
// ---------------------------------------------------------------------------
export type Empresa = { nome: string; telefone?: string; avaliacoes?: number; nota?: number; nicho?: string; categoria?: string };
export type Diagnostico = { sinais: string[]; situacao: string; score: number; provas: string[] };

const NICHO_AGENDA = /cl[ií]nic|odont|dent|est[ée]tic|sal[aã]o|barbear|pet|veterin|fisio|psic|nutri|academi|pilates|laborat|diagn[oó]st|m[eé]dic|spa|manicure|cabelei|tatu|consult|advoc|oficina/i;

export function celular(tel = ""): boolean {
  const d = tel.replace(/\D/g, "").replace(/^55(?=\d{10,11}$)/, "");
  return d.length === 11 && d[2] === "9";
}

export function diagnosticar(e: Empresa, f: Fatos | null): Diagnostico {
  const s = new Set<string>();
  const provas: string[] = [];
  const av = e.avaliacoes || 0, nota = e.nota || 0;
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
    const prob: string[] = [];
    if (!f.https) { s.add("SEM_HTTPS"); prob.push("Sem cadeado de segurança (aparece \"não seguro\")"); }
    if (!f.mobile) { s.add("SEM_MOBILE"); prob.push("Não é adaptado para celular"); }
    if (!f.whatsapp) { s.add("SEM_WHATSAPP"); prob.push("Não tem botão de WhatsApp"); }
    if (f.ano && f.ano <= new Date().getFullYear() - 3) { s.add("SITE_DESATUALIZADO"); prob.push(`Rodapé parado em ${f.ano}`); }
    if ((f.ms || 0) > 4500) { s.add("SITE_LENTO"); prob.push(`Demorou ${(f.ms! / 1000).toFixed(1)}s para carregar`); }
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

// ---------------------------------------------------------------------------
// Google Places (New)
// ---------------------------------------------------------------------------
const CAMPOS = "places.id,places.displayName,places.formattedAddress,places.nationalPhoneNumber,places.internationalPhoneNumber,places.websiteUri,places.googleMapsUri,places.rating,places.userRatingCount,places.location,places.primaryTypeDisplayName,places.businessStatus,nextPageToken";

async function places(chave: string, corpo: Record<string, unknown>, campos = CAMPOS) {
  const r = await fetch("https://places.googleapis.com/v1/places:searchText", {
    method: "POST",
    headers: { "content-type": "application/json", "X-Goog-Api-Key": chave, "X-Goog-FieldMask": campos },
    body: JSON.stringify({ languageCode: "pt-BR", regionCode: "BR", ...corpo }),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(j?.error?.message || `Google respondeu ${r.status}`);
  return j;
}

const LIMITE_DIA = 28; // a cota do Google está em 30/dia; 28 deixa folga

async function gastar(db: any) {
  const { data, error } = await db.rpc("gastar_busca", { limite: LIMITE_DIA });
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Limite diário de buscas do Google atingido. Amanhã tem mais.");
}

export async function buscarMaps(chave: string, db: any, nicho: string, cidade: string, uf: string, raioKm: number, volume: number) {
  const chaveCentro = `${cidade.toLowerCase()}|${uf}`;
  let loc: any = null;
  const { data: c } = await db.from("centros").select("lat,lng").eq("chave", chaveCentro).maybeSingle();
  if (c) loc = { latitude: c.lat, longitude: c.lng };
  else {
    await gastar(db);
    const centro = await places(chave, { textQuery: `${cidade} ${uf} Brasil`, pageSize: 1 }, "places.location");
    loc = centro.places?.[0]?.location || null;
    if (loc) await db.from("centros").upsert({ chave: chaveCentro, lat: loc.latitude, lng: loc.longitude });
  }
  const out: Record<string, any>[] = [];
  let token: string | undefined;
  for (let pg = 0; pg < 3 && out.length < volume; pg++) {
    await gastar(db);
    const j = await places(chave, {
      textQuery: `${nicho} em ${cidade} ${uf}`, pageSize: 20, pageToken: token,
      ...(loc ? { locationBias: { circle: { center: loc, radius: Math.min(50000, raioKm * 1000) } } } : {}),
    });
    for (const p of j.places || []) if (p.businessStatus !== "CLOSED_PERMANENTLY") out.push(p);
    token = j.nextPageToken;
    if (!token) break;
    await new Promise((r) => setTimeout(r, 1200));
  }
  return out.slice(0, volume);
}

// ---------------------------------------------------------------------------
// Prévia: fotos, avaliações e horário reais do Google, buscados quando a prévia abre.
// Guarda por 6 horas pra não pagar de novo a cada recarga. Tetos mensais seguram o grátis.
// ---------------------------------------------------------------------------
const TETO_MES = { detalhes: 900, fotos: 900 };

async function gastarMes(db: any, sku: "detalhes" | "fotos", qtd: number) {
  const { data } = await db.rpc("gastar_mes", { sku, qtd, limite: TETO_MES[sku] });
  return !!data;
}

async function previaExtra(db: any, slug: string) {
  if (!/^[a-z0-9]{6,20}$/.test(slug)) return json({ erro: "código inválido" }, 400);
  const { data: pv } = await db.from("previas").select("slug, lead_id, extra, extra_em").eq("slug", slug).maybeSingle();
  if (!pv) return json({ erro: "não encontrada" }, 404);
  if (pv.extra && pv.extra_em && Date.now() - new Date(pv.extra_em).getTime() < 6 * 3600e3) return json(pv.extra);
  const { data: lead } = await db.from("leads").select("place_id, site").eq("id", pv.lead_id).maybeSingle();
  const chave = Deno.env.get("GOOGLE_MAPS_KEY") || "";
  if (!lead?.place_id || !chave || !(await gastarMes(db, "detalhes", 1))) return json({ fotos: [], avaliacoes: [], horario: [], site: lead?.site || "" });
  const r = await fetch(`https://places.googleapis.com/v1/places/${encodeURIComponent(lead.place_id)}?languageCode=pt-BR&regionCode=BR`, {
    headers: { "X-Goog-Api-Key": chave, "X-Goog-FieldMask": "photos,reviews,regularOpeningHours,editorialSummary,googleMapsUri" },
  });
  const p = await r.json().catch(() => ({}));
  if (!r.ok) return json({ fotos: [], avaliacoes: [], horario: [] });
  const nomes = (p.photos || []).slice(0, 4).map((f: any) => f.name);
  const fotos: { url: string; autor: string }[] = [];
  if (nomes.length && (await gastarMes(db, "fotos", nomes.length))) {
    await Promise.all(nomes.map(async (n: string, i: number) => {
      const m = await fetch(`https://places.googleapis.com/v1/${n}/media?maxWidthPx=1600&skipHttpRedirect=true`, { headers: { "X-Goog-Api-Key": chave } });
      const j = await m.json().catch(() => ({}));
      if (j.photoUri) fotos[i] = { url: j.photoUri, autor: p.photos[i]?.authorAttributions?.[0]?.displayName || "" };
    }));
  }
  const avaliacoes = (p.reviews || []).filter((v: any) => (v.rating || 0) >= 4 && (v.text?.text || v.originalText?.text)).slice(0, 5).map((v: any) => ({
    autor: v.authorAttribution?.displayName || "Cliente", foto: v.authorAttribution?.photoUri || "", link: v.authorAttribution?.uri || "",
    nota: v.rating, texto: (v.text?.text || v.originalText?.text || "").slice(0, 420), quando: v.relativePublishTimeDescription || "",
  }));
  const extra = {
    fotos: fotos.filter(Boolean), avaliacoes,
    horario: p.regularOpeningHours?.weekdayDescriptions || [],
    resumo: p.editorialSummary?.text || "", maps: p.googleMapsUri || "", site: lead?.site || "",
  };
  await db.from("previas").update({ extra, extra_em: new Date().toISOString() }).eq("slug", slug);
  return json(extra);
}

function codigo() {
  const a = "abcdefghjkmnpqrstuvwxyz23456789";
  return Array.from(crypto.getRandomValues(new Uint8Array(9)), (b) => a[b % a.length]).join("");
}

// ---------------------------------------------------------------------------
// Servidor
// ---------------------------------------------------------------------------
async function emLotes<T>(itens: T[], n: number, fn: (x: T) => Promise<void>) {
  let i = 0;
  await Promise.all(Array.from({ length: n }, async () => { while (i < itens.length) await fn(itens[i++]); }));
}

function json(dado: unknown, status = 200) {
  return new Response(JSON.stringify(dado), { status, headers: { ...CORS, "content-type": "application/json" } });
}

async function processar(db: any, v: any, entradas: any[], fonte: "maps" | "lista") {
  let auditadas = 0, quentes = 0;
  await db.from("varreduras").update({ status: "auditando", total: entradas.length, etapa: `Auditando ${entradas.length} empresas` }).eq("id", v.id);
  await emLotes(entradas, 6, async (p) => {
    const emp = fonte === "maps"
      ? { place_id: p.id, nome: p.displayName?.text || "Sem nome", categoria: p.primaryTypeDisplayName?.text || "", endereco: p.formattedAddress || "",
          telefone: p.nationalPhoneNumber || "", site: p.websiteUri || "", maps_url: p.googleMapsUri || "",
          nota_google: p.rating ?? null, avaliacoes: p.userRatingCount || 0, lat: p.location?.latitude, lng: p.location?.longitude }
      : { place_id: "url:" + p.replace(/^https?:\/\//, "").replace(/\/$/, ""), nome: p.replace(/^https?:\/\/(www\.)?/, "").split("/")[0], categoria: "", endereco: "",
          telefone: "", site: p, maps_url: "", nota_google: null, avaliacoes: 0 };
    const fatos = emp.site ? await auditarSite(emp.site) : null;
    if (fonte === "lista" && fatos?.titulo) emp.nome = fatos.titulo.split(/[|\-–—]/)[0].trim() || emp.nome;
    const d = diagnosticar({ nome: emp.nome, telefone: emp.telefone, avaliacoes: emp.avaliacoes, nota: emp.nota_google ?? 0, nicho: v.nicho, categoria: emp.categoria }, fatos);
    const linha = { ...emp, org_id: v.org_id, varredura_id: v.id, nicho: v.nicho, cidade: v.cidade, uf: v.uf,
      auditoria: { ...(fatos || {}), provas: d.provas, em: new Date().toISOString() }, sinais: d.sinais, situacao: d.situacao, score: d.score };
    const { data: salvo, error } = await db.from("leads").upsert(linha, { onConflict: "org_id,place_id" }).select("id").single();
    if (error) console.error(error.message);
    // empresa quente com problema de site ganha uma prévia pronta
    if (salvo && d.score >= 70 && d.situacao !== "ok") {
      await db.from("previas").upsert({ slug: codigo(), org_id: v.org_id, lead_id: salvo.id, dados: {
        nome: emp.nome, categoria: emp.categoria, nicho: v.nicho, cidade: v.cidade, uf: v.uf, endereco: emp.endereco, telefone: emp.telefone,
        nota: emp.nota_google, avaliacoes: emp.avaliacoes, maps_url: emp.maps_url, site: emp.site || "", situacao: d.situacao } }, { onConflict: "lead_id", ignoreDuplicates: true });
    }
    auditadas++; if (d.score >= 70) quentes++;
    if (auditadas % 3 === 0 || auditadas === entradas.length)
      await db.from("varreduras").update({ auditadas, quentes, etapa: `Auditando: ${auditadas} de ${entradas.length}` }).eq("id", v.id);
  });
  await db.from("varreduras").update({ status: "pronta", auditadas, quentes, etapa: "Pronta", concluido: new Date().toISOString() }).eq("id", v.id);
}

// Relógio: a cada chamada, roda UMA cidade de UMA busca automática que esteja no horário
async function agendado(db: any, ficha: string) {
  if (!ficha) return json({ erro: "sem ficha" }, 401);
  const { data: ok } = await db.from("cron_fichas").delete().eq("ficha", ficha).gte("criado", new Date(Date.now() - 10 * 60000).toISOString()).select();
  if (!ok?.length) return json({ erro: "ficha inválida" }, 401);
  const chave = Deno.env.get("GOOGLE_MAPS_KEY") || "";
  const agora = new Date(Date.now() - 3 * 3600000); // Brasília
  const hoje = agora.toISOString().slice(0, 10), hora = agora.getUTCHours();
  const { data: lista } = await db.from("cacadas").select("*").eq("ativa", true).lte("hora", hora).order("criado");
  const c = (lista || []).find((x: any) => x.dia_rodada !== hoje || x.feitas_hoje < Math.min(x.por_dia, x.cidades.length));
  if (!c) return json({ nada: true });
  const feitas = c.dia_rodada === hoje ? c.feitas_hoje : 0;
  if (feitas >= Math.min(c.por_dia, c.cidades.length)) return json({ nada: true });
  const alvo = c.cidades[c.indice % c.cidades.length];
  const { data: v, error } = await db.from("varreduras").insert({ org_id: c.org_id, nicho: c.nicho, cidade: alvo.cidade, uf: alvo.uf || "",
    raio_km: 20, volume: c.volume, status: "buscando", etapa: "Busca automática" }).select().single();
  if (error) return json({ erro: error.message }, 500);
  await db.from("cacadas").update({ dia_rodada: hoje, feitas_hoje: feitas + 1, indice: c.indice + 1, ultimo_status: `${alvo.cidade}: rodando` }).eq("id", c.id);
  const status = `${alvo.cidade}: em andamento`;
  const trabalho = (async () => {
    let fim = `${alvo.cidade}/${alvo.uf || ""}: ok`;
    try {
      const entradas = await buscarMaps(chave, db, c.nicho, alvo.cidade, alvo.uf || "", 20, c.volume);
      await processar(db, v, entradas, "maps");
    } catch (e) {
      fim = `${alvo.cidade}: ${String((e as Error).message || e).slice(0, 120)}`;
      await db.from("varreduras").update({ status: "erro", erro: fim, etapa: "Deu erro" }).eq("id", v.id);
      if (/Limite diário/.test(fim)) await db.from("cacadas").update({ feitas_hoje: 999, indice: c.indice }).eq("id", c.id);
    }
    await db.from("cacadas").update({ ultimo_status: fim }).eq("id", c.id);
  })();
  // @ts-ignore EdgeRuntime existe no Supabase
  if (typeof EdgeRuntime !== "undefined") EdgeRuntime.waitUntil(trabalho); else await trabalho;
  return json({ ok: true, status });
}

async function atender(req: Request): Promise<Response> {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ erro: "Use POST" }, 405);
  const url = Deno.env.get("SUPABASE_URL")!;
  let chaveServ = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  if (!chaveServ) { try { chaveServ = Object.values(JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}"))[0] as string || ""; } catch { /* sem chave */ } }
  const db = createClient(url, chaveServ, { auth: { persistSession: false } });
  const b0 = await req.clone().json().catch(() => ({}));
  if (b0.modo === "agendado") return await agendado(db, b0.ficha);
  if (b0.modo === "previa") return await previaExtra(db, String(b0.slug || ""));
  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  const { data: u } = await db.auth.getUser(token);
  if (!u?.user) return json({ erro: "Faça login de novo." }, 401);
  const { data: m } = await db.from("membros").select("org_id").eq("user_id", u.user.id).order("criado").limit(1).maybeSingle();
  if (!m) return json({ erro: "Conta sem agência." }, 403);

  const b = await req.json().catch(() => ({}));
  const modo = b.modo === "lista" ? "lista" : "maps";
  const nicho = String(b.nicho || "").slice(0, 80).trim();
  const cidade = String(b.cidade || "").slice(0, 80).trim();
  const uf = String(b.uf || "").slice(0, 2).toUpperCase();
  const raio = Math.max(1, Math.min(50, +b.raio_km || 12));
  const volume = [20, 40, 60].includes(+b.volume) ? +b.volume : 20;
  const urls: string[] = modo === "lista"
    ? [...new Set(String(b.urls || "").split(/[\s,;]+/).map((x: string) => normalizaUrl(x)).filter((x: string) => /\.[a-z]{2,}/i.test(x)))].slice(0, 40)
    : [];
  if (modo === "maps" && (!nicho || !cidade)) return json({ erro: "Diga o nicho e a cidade." }, 400);
  if (modo === "lista" && !urls.length) return json({ erro: "Cole pelo menos um site." }, 400);

  const chave = Deno.env.get("GOOGLE_MAPS_KEY") || "";
  if (modo === "maps" && !chave) return json({ erro: "Falta a chave do Google Maps (GOOGLE_MAPS_KEY) no Supabase." }, 500);

  const { data: v, error } = await db.from("varreduras").insert({
    org_id: m.org_id, nicho: modo === "lista" ? (nicho || "Minha lista") : nicho, cidade: modo === "lista" ? (cidade || "—") : cidade,
    uf, raio_km: raio, volume: modo === "lista" ? urls.length : volume, status: "buscando", etapa: modo === "lista" ? "Lendo sua lista" : "Procurando no Google Maps",
  }).select().single();
  if (error) return json({ erro: error.message }, 500);

  const trabalho = (async () => {
    try {
      const entradas = modo === "lista" ? urls : await buscarMaps(chave, db, nicho, cidade, uf, raio, volume);
      await processar(db, v, entradas, modo);
    } catch (e) {
      await db.from("varreduras").update({ status: "erro", erro: String((e as Error).message || e).slice(0, 300), etapa: "Deu erro" }).eq("id", v.id);
    }
  })();
  // @ts-ignore EdgeRuntime existe no Supabase
  if (typeof EdgeRuntime !== "undefined") EdgeRuntime.waitUntil(trabalho); else await trabalho;
  return json({ varredura: v.id });
}

if (!Deno.env.get("FARO_TESTE")) Deno.serve(atender);
