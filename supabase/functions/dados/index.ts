// Leituras públicas do app Bússola sem chave no navegador.
// O site chama esta função (sem apikey); ela lê do banco com a chave que fica só no servidor (variável do Supabase).
// Só três leituras fixas, só leitura: painel de mercado, versão das tabelas do comex e a base de NCMs.
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type", "Access-Control-Allow-Methods": "GET, OPTIONS" };
const U = Deno.env.get("SUPABASE_URL")!, K = Deno.env.get("SUPABASE_ANON_KEY")!;
const H = { apikey: K, Authorization: "Bearer " + K, "Content-Type": "application/json" };
const LEITURAS: Record<string, [string, RequestInit, number]> = {
  painel: ["/rest/v1/app_painel?id=eq.atual&select=dados", { headers: H }, 60],
  fontes: ["/rest/v1/comex_fontes?id=eq.atual&select=gerado,carregado_em", { headers: H }, 300],
  base: ["/rest/v1/rpc/comex_base", { method: "POST", headers: H, body: "{}" }, 0],
};

// teto simples por endereço (best-effort, por instância): evita flood que gasta egress/compute
const usos = new Map<string, number[]>();
function limite(ip: string) { // até 120 leituras por minuto por endereço
  const agora = Date.now(), l = (usos.get(ip) || []).filter((t) => agora - t < 60e3);
  if (l.length >= 120) return false;
  l.push(agora); usos.set(ip, l); if (usos.size > 5000) usos.clear(); return true;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "?";
  if (!limite(ip)) return new Response(JSON.stringify({ erro: "muitas leituras seguidas" }), { status: 429, headers: { ...CORS, "Content-Type": "application/json" } });
  const l = LEITURAS[new URL(req.url).searchParams.get("t") || ""];
  if (!l) return new Response(JSON.stringify({ erro: "leitura desconhecida" }), { status: 400, headers: { ...CORS, "Content-Type": "application/json" } });
  const r = await fetch(U + l[0], l[1]);
  return new Response(r.body, { status: r.status, headers: { ...CORS, "Content-Type": "application/json; charset=utf-8", "Cache-Control": `public, max-age=${l[2]}` } });
});
