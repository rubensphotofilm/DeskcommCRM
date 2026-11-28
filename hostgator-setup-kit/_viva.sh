# shellcheck shell=bash
# VIVA — o que a camada da Viva Films acrescenta ao kit. Sourceado pelo
# update.sh DEPOIS do _common.sh (usa pg_container, url_do_schema, c_grn, c_ylw).
#
# aplicar_banco_da_viva: aplica supabase/viva/*.sql em ordem, depois do
# baseline. Os arquivos são idempotentes e só criam tabelas `viva_*`; falha de
# um deles avisa e segue (o CRM continua inteiro sem a camada).
aplicar_banco_da_viva() {
  local dir="${1:-$PROJECT_DIR}" log="${2:-$PROJECT_DIR/.deskcomm-banco.log}" f nome
  [ -d "$dir/supabase/viva" ] || return 0
  for f in "$dir"/supabase/viva/*.sql; do
    [ -f "$f" ] || continue
    nome="$(basename "$f")"
    printf '\n── viva: %s ──\n' "$nome" >>"$log" 2>/dev/null || true
    if pg_container -i -v "$f:/v.sql:ro" postgres:17-alpine \
         psql "$(url_do_schema)" -q -v ON_ERROR_STOP=1 -f /v.sql >>"$log" 2>&1; then
      c_grn "✓ Viva: $nome aplicado"
    else
      c_ylw "⚠ Viva: $nome não aplicou (o detalhe está em .deskcomm-banco.log). O CRM segue funcionando."
    fi
  done
}

# completar_env_da_viva: liga os avisos do roadmap sem edição manual do .env.
# Se a Central antiga da Viva está ao lado (<pai do CRM>/viva/deploy/viva.env),
# reaproveita dela a chave do Resend, o remetente e o token do CRM. Só preenche
# o que FALTA no .env (nunca troca uma linha VIVA_ que já existe), nunca mostra
# valor na tela, e o token só entra se tiver o escopo `mcp:write` (o que a rota
# de mensagens exige). Roda antes do `up -d`, então o app sobe já com as chaves.
completar_env_da_viva() {
  local env="${1:-$PROJECT_DIR/.env}" dir="${2:-$PROJECT_DIR}" central token hash escopos ligou=""
  central="${VIVA_ENV_DA_CENTRAL:-$(dirname "$dir")/viva/deploy/viva.env}"
  [ -f "$env" ] || return 0
  _viva_tem() { grep -qE "^$1=." "$env" 2>/dev/null; }
  _viva_de() { { grep -E "^$1=" "$central" 2>/dev/null || true; } | head -1 | cut -d= -f2- | sed "s/^['\"]//; s/['\"]\$//"; }
  _viva_poe() { # <chave> <valor>: só se faltar e houver valor
    [ -n "$2" ] || return 0
    _viva_tem "$1" && return 0
    sed -i "/^$1=/d" "$env"
    printf '%s=%s\n' "$1" "$2" >>"$env"
    ligou="$ligou $1"
  }
  if [ -f "$central" ]; then
    _viva_poe VIVA_RESEND_API_KEY "$(_viva_de RESEND_API_KEY)"
    _viva_poe VIVA_EMAIL_FROM "$(_viva_de EMAIL_FROM)"
    _viva_poe VIVA_EMAIL_REPLY_TO "$(_viva_de EMAIL_REPLY_TO)"
    if ! _viva_tem VIVA_CRM_TOKEN; then
      token="$(_viva_de CRM_API_TOKEN)"
      if [ -n "$token" ]; then
        hash="$(printf '%s' "$token" | sha256sum | cut -d' ' -f1)"
        escopos="$(pg_container postgres:17-alpine psql "$(url_do_schema)" -tAc \
          "select array_to_string(scopes, ',') from public.api_tokens where token_hash = decode('$hash', 'hex') and revoked_at is null" 2>/dev/null || true)"
        case ",$escopos," in
          *,mcp:write,*) _viva_poe VIVA_CRM_TOKEN "$token" ;;
          *) c_ylw "⚠ Viva: o token da Central não tem o escopo mcp:write; o WhatsApp dos avisos segue simulado." ;;
        esac
      fi
    fi
  fi
  if ! _viva_tem VIVA_URL_PUBLICA; then
    _viva_poe VIVA_URL_PUBLICA "$({ grep -E '^NEXT_PUBLIC_APP_URL=' "$env" || true; } | head -1 | cut -d= -f2- | sed "s/^['\"]//; s/['\"]\$//")"
  fi
  [ -z "$ligou" ] || c_grn "✓ Viva: avisos do roadmap configurados (${ligou# })"
  unset -f _viva_tem _viva_de _viva_poe
}
