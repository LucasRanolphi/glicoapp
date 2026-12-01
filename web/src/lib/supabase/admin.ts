import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL } from "./env";

/**
 * Cliente com a chave secreta (service_role), que IGNORA as regras de
 * segurança do banco. Só no servidor, e só para tarefas sem usuário logado
 * (ex.: reenviar alertas) ou que precisam do e-mail de outras pessoas.
 * Fica desligado enquanto SUPABASE_SERVICE_ROLE_KEY não estiver configurada.
 */
export function createAdminClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key || !SUPABASE_URL || typeof window !== "undefined") return null;
  return createClient(SUPABASE_URL, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
