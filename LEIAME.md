# Faro (nome provisório)

Prospecção com auditoria: varre o Google Maps, audita o site de cada empresa, dá nota de 0 a 100 e monta a mensagem pronta para o WhatsApp.

## Partes
- `app/` — o aplicativo (HTML, CSS e JS puros). Sem `config.js` preenchido abre em modo demonstração; com `?demo` na URL também.
- `supabase/schema.sql` — banco, regras de acesso (cada conta só vê a própria agência) e funções.
- `supabase/functions/varrer/index.ts` — varredura no Google Maps + auditoria dos sites + nota.
- `testes/` — `FARO_TESTE=1 deno test -A testes/` e `python3 testes/e2e.py` (com `python3 -m http.server 8765` rodando em `app/`).

## Já está no ar
- Supabase: projeto `faro` (São Paulo), banco criado, função `varrer` publicada, cadastro aberto desligado.

## Falta (só o Victor pode fazer)
1. **Usuário:** Supabase → Authentication → Users → Add user → e-mail e senha.
2. **Chave do Google Maps:** console.cloud.google.com → criar projeto → ativar "Places API (New)" → ativar faturamento → Credenciais → Criar chave de API (restringir a "Places API (New)") → colar no Supabase em Edge Functions → Secrets com o nome `GOOGLE_MAPS_KEY`.
3. **Endereço:** repositório `faro` no GitHub com Pages ligado (ou domínio próprio).

Sem a chave do Google, o modo "Minha lista" (colar sites) já funciona.
