## Issue

Closes #

## O que muda

<!-- Duas ou três frases, para quem nunca ouviu falar da demanda. O contexto está na issue e no PLAN.md; não repita. -->

## Evidência dos critérios de aceite

| Critério da issue | Teste ou verificação que prova |
| --- | --- |
|  |  |

## Definição de pronto

- [ ] Critérios de aceite atendidos, cada um com o teste que o prova (tabela acima)
- [ ] `pnpm verify` verde
- [ ] `pnpm test:coverage` acima do piso
- [ ] Os comandos dos módulos que a mudança aciona (contrato §6) verdes
- [ ] `/auditar` rodado no escopo, sem Alta nem Média em aberto, se a mudança casa com um gatilho do contrato §6 (segurança, portão, dependência nova); "n/a" se não casa
- [ ] `.sdd/features/<data>-<slug>/` com `PLAN.md` e `RECORD.md`, em commits próprios
- [ ] Docs atualizadas quando aplicável (`MAP.md`, `knowledge/`, ADR, threat model)
- [ ] Textos voltados ao usuário em pt-BR e sem travessão
- [ ] Nenhum check, teste, regra de lint, `deny` ou hook desligado, pulado ou afrouxado

## Checklist de segurança (`.sdd/knowledge/contexts/security.md`)

Marque o que se aplica e explique em uma linha; "n/a" quando a mudança não toca o tema.

- [ ] **Entrada externa nova** validada com Zod; nunca usada em shell, SQL cru, caminho ou redirect
- [ ] **Autorização** decidida no servidor, com teste de acesso cruzado quando há dono
- [ ] **Segredos**: nenhum no código, no log ou no `.env.example`
- [ ] **Dados pessoais** fora de URL, log e analytics
- [ ] **Dependência nova**: versão exata, justificativa abaixo, sem script de instalação novo (ou liberado com motivo em `allowBuilds`)
- [ ] **Portões** intactos: nenhum check, regra, `deny` ou hook afrouxado

### Dependências novas

<!-- Nome, versão, por que é necessária, alternativa sem dependência considerada, e a conferência
do pacote (code.md §11): repositório, quem mantém, idade, downloads semanais, licença.
"Nenhuma" se não houver. -->
