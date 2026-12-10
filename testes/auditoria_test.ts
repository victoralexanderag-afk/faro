import { ok as assert, deepStrictEqual as assertEquals } from "node:assert";
import { auditarSite, celular, diagnosticar, lerHtml, redeSocial } from "../supabase/functions/varrer/index.ts";

const BOM = `<!doctype html><html><head><title>Clínica Boa | Macapá</title>
<meta name="viewport" content="width=device-width"><script src="https://connect.facebook.net/en_US/fbevents.js"></script>
<script>fbq('init','123');gtag('config','G-ABC');gtag('config','AW-123456789')</script></head>
<body><a href="https://wa.me/5596991112222">WhatsApp</a><a>Agende sua consulta</a>
<form><input type="email" name="email"></form><footer>© 2026 Clínica Boa</footer></body></html>`;

const VELHO = `<html><head><title>Ótica Antiga</title></head><body><p>Bem-vindo</p><footer>Copyright 2015-2019 Ótica</footer></body></html>`;

function falso(mapa: Record<string, { status?: number; corpo?: string; url?: string; erro?: string; demora?: number }>): typeof fetch {
  return (async (input: string | URL | Request, init?: RequestInit) => {
    const u = String(input);
    const r = mapa[u];
    if (!r) throw new TypeError("dns error: failed to lookup address information: Name or service not known");
    if (r.demora) await new Promise((ok, no) => {
      const t = setTimeout(ok, r.demora);
      init?.signal?.addEventListener("abort", () => { clearTimeout(t); no(new DOMException("abort", "AbortError")); });
    });
    if (r.erro) throw new TypeError(r.erro);
    const resp = new Response(r.corpo ?? "", { status: r.status ?? 200 });
    Object.defineProperty(resp, "url", { value: r.url ?? u });
    return resp;
  }) as typeof fetch;
}

Deno.test("lê site completo", () => {
  const f = lerHtml(BOM, "https://clinicaboa.com.br/");
  assertEquals([f.https, f.mobile, f.whatsapp, f.formulario, f.agendamento, f.pixel_meta, f.google_ads, f.analytics],
    [true, true, true, true, true, true, true, true]);
  assertEquals(f.ano, 2026);
  assertEquals(f.titulo, "Clínica Boa | Macapá");
});

Deno.test("lê site velho", () => {
  const f = lerHtml(VELHO, "http://otica.com.br/");
  assertEquals([f.https, f.mobile, f.whatsapp, f.pixel_meta], [false, false, false, false]);
  assertEquals(f.ano, 2019);
});

Deno.test("redes sociais contam como sem site", async () => {
  assertEquals(redeSocial("instagram.com/clinica"), "Instagram");
  assertEquals(redeSocial("https://www.facebook.com/x"), "Facebook");
  assertEquals(redeSocial("https://clinica.com.br"), undefined);
  const f = await auditarSite("https://instagram.com/x", falso({}));
  assertEquals(f.rede_social, "Instagram");
  // site que redireciona para o Instagram
  const g = await auditarSite("http://meusite.com", falso({ "http://meusite.com": { url: "https://www.instagram.com/meu" } }));
  assertEquals(g.rede_social, "Instagram");
});

Deno.test("site fora do ar, 404 e lento", async () => {
  const f = await auditarSite("clinicamorta.com.br", falso({}));
  assertEquals(f.erro, "Endereço não existe (erro de DNS)");
  const g = await auditarSite("http://x.com.br", falso({ "http://x.com.br": { status: 404, corpo: "nf" } }));
  assertEquals(g.erro, "HTTP 404");
  const h = await auditarSite("http://lento.com.br", falso({ "http://lento.com.br": { demora: 500 } }), 100);
  assertEquals(h.erro, "Demorou demais para abrir");
});

Deno.test("celular x fixo", () => {
  assert(celular("(96) 99150-5109"));
  assert(celular("+55 96 99150-5109"));
  assert(!celular("(96) 3222-1010"));
  assert(!celular(""));
});

Deno.test("notas fazem sentido", () => {
  const semSite = diagnosticar({ nome: "CSI", telefone: "(96) 99150-5109", avaliacoes: 161, nota: 4.6, nicho: "Clínica médica" }, null);
  assertEquals(semSite.situacao, "sem_site");
  assert(semSite.score >= 70, `sem site forte deveria ser quente: ${semSite.score}`);
  assert(semSite.sinais.includes("SEM_SITE") && semSite.sinais.includes("BOA_REPUTACAO") && semSite.sinais.includes("NICHO_AGENDA"));

  const otimo = diagnosticar({ nome: "Clínica Boa", telefone: "(96) 99111-2222", avaliacoes: 30, nota: 4.8 },
    { url: "https://clinicaboa.com.br", ms: 900, ...lerHtml(BOM, "https://clinicaboa.com.br/") });
  assertEquals(otimo.situacao, "ok");
  assert(otimo.score < 40, `site ótimo deveria ser frio: ${otimo.score}`);

  const velho = diagnosticar({ nome: "Ótica", telefone: "(96) 3222-1010", avaliacoes: 80, nota: 4.5 },
    { url: "http://otica.com.br", ms: 6000, ...lerHtml(VELHO, "http://otica.com.br/") });
  assertEquals(velho.situacao, "refazer");
  assert(velho.sinais.includes("SITE_DESATUALIZADO") && velho.sinais.includes("SITE_LENTO") && velho.sinais.includes("SEM_PIXEL"));

  const fantasma = diagnosticar({ nome: "Sem fone", avaliacoes: 0 }, null);
  assert(fantasma.score < 40);
  assert(semSite.score > velho.score && velho.score > otimo.score);
});
