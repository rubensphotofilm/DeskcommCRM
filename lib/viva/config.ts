/**
 * VIVA — configuração da camada da Viva Films, lida do ambiente.
 *
 * Fica fora de `lib/env.ts` de propósito: aquele arquivo é do CRM e muda a cada
 * versão; as chaves da Viva moram no `.env` da instalação com prefixo `VIVA_`.
 * Faltando uma chave, o canal correspondente vira "simulado" (o aviso fica no
 * histórico, sem sair), nunca um erro.
 */
import { env } from "@/lib/env";

function ler(nome: string): string {
  return (process.env[nome] ?? "").trim();
}

export function configDaViva() {
  const urlPublica = (ler("VIVA_URL_PUBLICA") || env.NEXT_PUBLIC_APP_URL || "").replace(/\/+$/, "");
  return {
    /** Endereço que o cliente abre (o mesmo domínio do CRM). */
    urlPublica,
    resendKey: ler("VIVA_RESEND_API_KEY"),
    emailDe: ler("VIVA_EMAIL_FROM") || "Viva Films <avisos@vivafilms.pro>",
    emailResponderPara: ler("VIVA_EMAIL_REPLY_TO"),
    /** Token `dsk_` da própria organização, para o WhatsApp sair pelo número conectado no CRM. */
    crmToken: ler("VIVA_CRM_TOKEN"),
    /** Onde o próprio app escuta dentro do contêiner. */
    crmUrlInterna: (ler("VIVA_CRM_URL_INTERNA") || "http://127.0.0.1:3000").replace(/\/+$/, ""),
  };
}

export function linkDoCliente(token: string): string {
  const base = configDaViva().urlPublica;
  return `${base}/viva/r/${token}`;
}
