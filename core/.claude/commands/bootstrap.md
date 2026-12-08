---
description: Confirma o mapa com evidência e prepara o GitHub (rótulos e proteção da main), logo depois de aplicar o boilerplate ou quando o mapa estiver desatualizado
argument-hint: <inicial | revisao>
---

Use logo depois de aplicar o boilerplate (`inicial`) ou quando o `MAP.md` estiver desatualizado
(`revisao`). O objetivo é manter o contexto mínimo para as próximas sessões trabalharem com
segurança, não documentar tudo.

## Passos

1. Leia `AGENTS.md`, contrato, brief, `MAP.md`, `DECISIONS/` e `.sdd/local/` por último.
2. Inspecione **só em leitura**: `package.json` da raiz, dos apps e dos pacotes, `turbo.json`,
   `.github/workflows/`, `.env.example`, os testes e os `RECORD.md` recentes. Não abra `.env` nem
   `.env.*` (exceto `.env.example`).
3. Identifique, com caminho de arquivo:
   - apps e pacotes, e se respeitam `knowledge/contexts/`;
   - comandos **realmente definidos** nos `package.json`, e se batem com o §6 do contrato e com
     `.claude/settings.json`;
   - se os pré-requisitos do modo autônomo (contrato §3.2) existem;
   - divergências entre código, `MAP.md`, `knowledge/`, ADRs e `RECORD.md`;
   - no modo `inicial`: placeholders que sobraram (`rg '\{\{[A-Z_]+\}\}'`) e seções do brief vazias.
4. Rode só o que é barato e seguro (`pnpm verify`).
5. **No modo `inicial`, o GitHub** (cada item é ação externa: liste e peça aprovação antes):
   - Rótulos do contrato §3.2: `gh label create <nome> --color <cor> --description <texto>` para os
     que faltam (`gh label list`).
   - Proteção da `main`: `gh api repos/{owner}/{repo}/branches/main/protection` para ver o que
     existe. Se o plano permitir (repositório público ou plano pago), exija o check `ci-ok`, PR
     antes do merge e histórico linear. Se a API responder 403, registre em `MAP.md` → "Dívidas
     conhecidas" que a trava é só local.
   - Varredura de segredos e alertas de dependência do GitHub: confira se estão ligados.
6. Antes de editar, entregue um relatório com **Evidências**, **Hipóteses**, **Lacunas para o dev**
   e **Plano de preenchimento** (arquivos que serão alterados).
7. **Pare e espere aprovação.**
8. Aprovado: atualize `MAP.md` (`PLANEJADO` → `IMPLEMENTADO` com caminho, ou correção), o §6 do
   contrato se os comandos mudaram, e `knowledge/` só onde o código provou que estava errado.
9. Se mudou mais que o `MAP.md`, registre como demanda em `.sdd/features/`.
