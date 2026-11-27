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
