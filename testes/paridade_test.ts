import { deepStrictEqual } from "node:assert";
import { createRequire } from "node:module";
import { diagnosticar } from "../supabase/functions/varrer/index.ts";
const D = createRequire(import.meta.url)("../app/diag.js");
Deno.test("diagnóstico do app = diagnóstico do servidor (500 casos)", () => {
  let x = 42; const r = () => ((x = (x * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
  for (let i = 0; i < 500; i++) {
    const tipo = r();
    const f = tipo < .3 ? null : tipo < .4 ? { url: "u", rede_social: "Instagram" } : tipo < .5 ? { url: "u", erro: "HTTP 500" }
      : { url: "u", https: r() < .5, mobile: r() < .5, whatsapp: r() < .5, formulario: r() < .5, agendamento: r() < .5, pixel_meta: r() < .5,
          google_ads: r() < .5, analytics: r() < .5, ms: Math.floor(r() * 9000), ano: r() < .5 ? 2015 + Math.floor(r() * 12) : undefined };
    const e = { nome: r() < .3 ? "Clínica X" : "Loja Y", telefone: r() < .2 ? "" : r() < .5 ? "(96) 99111-2222" : "(96) 3222-1111",
      avaliacoes: Math.floor(r() * 300), nota: Math.round(r() * 50) / 10, nicho: r() < .5 ? "pet shop" : "loja" };
    deepStrictEqual(D.diagnosticar({ ...e }, f), diagnosticar(e, f as any), JSON.stringify({ e, f }));
  }
});
