# Camada da Viva Films

Este fork (`rubensphotofilm/deskcommcrm`, branch `viva`) é o DeskcommCRM com
uma camada a mais, da Viva Films. A regra é uma só: **a camada soma, não
troca**. Nada do que o CRM já faz muda de comportamento, e a atualização do
CRM oficial continua entrando por merge.

## Onde mora cada coisa

| O quê | Onde |
|---|---|
| Regras e acesso a dados | `lib/viva/` |
| Rotas | `app/api/v1/viva/` e `app/api/v1/cron/viva-avisos/` |
| Telas da equipe | `app/app/viva/` |
| Página do cliente (link do roadmap) | `app/viva/r/[token]/` |
| Orçamentos (Precifica) | `public/viva/precifica/` (app embutido) |
| Banco | `supabase/viva/*.sql` (fora de `migrations/` e do `baseline.sql`) |
| Textos em espanhol | `lib/i18n/viva.ts` |
| Portas no menu | `lib/viva/navegacao.ts` |

## Linhas que a camada pôs em arquivos do CRM

São poucas e marcadas com `VIVA`, para o merge do oficial ser fácil:

- `lib/navigation/catalogo.ts`: importa `lib/viva/navegacao.ts`, espalha as
  portas da Viva, e tira **Atividades** e **Meta Ads** do menu lateral (seguem em
  "Ver tudo em Análise") para Orçamentos e Roadmaps caberem no teto de 15.
- `lib/i18n/dicionario.ts`: espalha `TEXTOS_DA_VIVA`.
- `lib/auth/public-paths.ts`: libera `/viva/r/<token>` (o link do cliente).
- `docker/scheduler/entrypoint.sh`: o cron `viva-avisos` a cada 2 minutos.
- Testes de cerca que listam portas e hosts: as linhas `VIVA` em
  `tests/unit/branding.test.ts` (hosts de fornecedor) e nas listas exatas de
  navegação.

## Banco

`supabase/viva/001_roadmap.sql` e `002_precifica.sql` são idempotentes e só
criam tabelas `viva_*`, com RLS por organização. Aplicar, depois do
`update.sh`, em ordem:

```bash
for f in supabase/viva/*.sql; do psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f "$f"; done
```

## Variáveis de ambiente (todas opcionais)

| Variável | Para quê | Sem ela |
|---|---|---|
| `VIVA_URL_PUBLICA` | base do link do cliente | usa `NEXT_PUBLIC_APP_URL` |
| `VIVA_RESEND_API_KEY` | e-mail dos avisos | aviso fica "simulado" |
| `VIVA_EMAIL_FROM`, `VIVA_EMAIL_REPLY_TO` | remetente e resposta | padrão da Viva |
| `VIVA_CRM_TOKEN` | token `dsk_` para o WhatsApp dos avisos | aviso fica "simulado" |
| `VIVA_CRM_URL_INTERNA` | onde o app se chama | `http://127.0.0.1:3000` |

Na VPS que ainda tem a Central antiga ao lado (`~/viva/deploy/viva.env`), a
atualização preenche sozinha o que faltar: `VIVA_RESEND_API_KEY`,
`VIVA_EMAIL_FROM`, `VIVA_EMAIL_REPLY_TO`, `VIVA_URL_PUBLICA` e, se o token da
Central tiver o escopo `mcp:write`, `VIVA_CRM_TOKEN` (`completar_env_da_viva`
em `hostgator-setup-kit/_viva.sh`). Nunca troca uma linha `VIVA_` que já existe.

## Roadmap

O roadmap de um negócio é montado das **tarefas** dele. O "molde" de cada
Plano de tarefa diz em que fase cada passo cai, se o cliente vê e com que nome.
Ajuste por tarefa vence o molde. A camada só LÊ `crm_tasks`. O cron
`viva-avisos` manda "etapa concluída" e "lembrete de prazo" por e-mail e
WhatsApp, com chave única para não repetir, e silêncio no WhatsApp entre 21h e 8h.

## Orçamentos

Primeira versão: o Precifica Viva roda numa moldura (`srcDoc`) dentro de
`/app/viva/orcamentos`, com as cores e a fonte do CRM (`crm-tema.css`), e os
dados no banco (`viva_precifica`, uma linha por organização, cópia por dia
guardada 30 dias). As telas vão ser reescritas em React aos poucos.

### Trazer os dados do app de PC

Em **Orçamentos › Ajustes**, o botão **Importar a pasta do app de PC** pede a
pasta dos dados do app (no app de PC: Ajustes › Abrir pasta dos dados). Sobem o
`dados.json` e as imagens (logo, fotos), e cada imagem mantém o id que os
orçamentos já citam. Importar de novo não duplica imagem. O que estava no CRM
vira a cópia do dia antes de ser trocado.

## Atualizar a VPS (este fork, não o oficial)

O botão **Atualizar** do CRM e o `update.sh` puxam as imagens de
`ghcr.io/rubensphotofilm/*` (o `IMG_NS` em `hostgator-setup-kit/_common.sh`)
e o código de `rubensphotofilm/DeskcommCRM`. Logo, atualizar **não apaga** a
camada da Viva, e o `update.sh` aplica `supabase/viva/*.sql` logo depois do
baseline (`hostgator-setup-kit/_viva.sh`).

Para publicar uma versão da Viva:

1. Trazer o oficial: `git fetch upstream && git merge upstream/main` na `viva`
   (conflito só nas linhas marcadas `VIVA`).
2. Levar a `viva` para a `main` do fork (`git push origin viva:main`). O CI
   (`publish-image.yml`) constrói as imagens para amd64 e arm64.
3. Criar a release no GitHub do fork, com tag **numérica** `vX.Y.Z` (marcada
   como "latest", não "pre-release"). É a release que o "Atualizar" enxerga.
   Sufixo como `-viva.1` NÃO serve: o kit recusa (`preflight_plataforma_atualizacao`
   em `_common.sh` exige `^v[0-9]+\.[0-9]+\.[0-9]+$`). A Viva usa o número do
   oficial com o último dígito à frente: oficial `v1.128.0` → Viva `v1.128.1`,
   `v1.128.2`…; ao trazer um oficial novo, segue dele (`v1.129.1`).

A primeira ida de uma VPS que ainda está no oficial não passa pelo botão: o
`update.sh` que está no disco é o oficial e procura as imagens no GHCR dele.
Uma vez só, na pasta do CRM:

```bash
git remote set-url origin https://github.com/rubensphotofilm/DeskcommCRM
git fetch origin --tags && git checkout vX.Y.Z
bash hostgator-setup-kit/update.sh --to vX.Y.Z --force
```

Uma vez só, no GitHub do fork: ligar o **Actions** e deixar os pacotes do
GHCR **públicos** (Package settings › Change visibility), senão a VPS não
consegue baixar as imagens.
