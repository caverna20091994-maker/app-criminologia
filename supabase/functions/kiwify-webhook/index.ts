// Função kiwify-webhook (Supabase Edge Function).
// A Kiwify chama esta função a cada compra aprovada, reembolso, chargeback ou cancelamento.
// Ela liga ou desliga o acesso do e-mail do comprador na tabela "alunos".
//
// Segurança: a URL cadastrada na Kiwify leva uma chave secreta (?chave=...).
// A mesma chave fica guardada no Supabase como segredo KIWIFY_CHAVE. Sem a chave certa, nada muda.
// Na criação da função, desligue "Verify JWT" (a Kiwify não envia login do Supabase).

import { createClient } from "npm:@supabase/supabase-js@2";

const LIBERA = ["order_approved", "compra_aprovada", "paid", "approved", "subscription_renewed"];
const BLOQUEIA = ["order_refunded", "compra_reembolsada", "refunded", "chargeback", "chargedback",
  "subscription_canceled", "canceled"];

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("use POST", { status: 405 });

  const chave = new URL(req.url).searchParams.get("chave");
  if (!chave || chave !== Deno.env.get("KIWIFY_CHAVE")) {
    return new Response("chave inválida", { status: 401 });
  }

  let corpo: Record<string, any>;
  try {
    corpo = await req.json();
  } catch {
    return new Response("corpo não é JSON", { status: 400 });
  }

  // A Kiwify manda os dados do comprador em "Customer"; aceitamos variações por segurança.
  const email = String(corpo?.Customer?.email ?? corpo?.customer?.email ?? corpo?.email ?? "")
    .trim().toLowerCase();
  const evento = String(corpo?.webhook_event_type ?? corpo?.order_status ?? corpo?.event ?? "")
    .toLowerCase();
  const pedido = String(corpo?.order_id ?? corpo?.order_ref ?? "");

  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

  // Guarda o aviso para conferência (mesmo os que não mudam nada).
  await db.from("eventos_kiwify").insert({ evento, email, pedido, bruto: corpo });

  if (!email) return new Response("sem e-mail no aviso", { status: 200 });

  let ativo: boolean | null = null;
  if (LIBERA.includes(evento)) ativo = true;
  if (BLOQUEIA.includes(evento)) ativo = false;
  if (ativo === null) return new Response(`evento ignorado: ${evento}`, { status: 200 });

  const { error } = await db.from("alunos").upsert({
    email, ativo, ultimo_evento: evento, pedido_kiwify: pedido, atualizado_em: new Date().toISOString(),
  });
  if (error) return new Response(`erro ao gravar: ${error.message}`, { status: 500 });

  return new Response(`${email}: ${ativo ? "liberado" : "bloqueado"}`, { status: 200 });
});
