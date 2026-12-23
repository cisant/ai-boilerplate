## Issue

Closes #

## O que muda

<!-- Duas ou três frases, para quem nunca ouviu falar da demanda. O contexto está na issue e no PLAN.md; não repita. -->

## Evidência dos critérios de aceite

| Critério da issue | Teste ou verificação que prova |
| --- | --- |
|  |  |

## Validação real

<!-- Se a demanda muda tela, rota ou fluxo: o print de cada caso de interface do VALIDATION.md, e os
casos em "Fora da validação", que o dev confere rodando. "Não se aplica" se não muda. -->

## Definição de pronto

- [ ] Critérios de aceite atendidos, cada um com o teste que o prova (tabela acima)
- [ ] `pnpm verify` verde
- [ ] `pnpm test:coverage` acima do piso
- [ ] Os testes que os módulos trazem, dentro do `pnpm verify` (contrato §6), verdes
- [ ] Artefatos da faixa da demanda (contrato §4), em commits próprios: `.sdd/features/<data>-<slug>/` com `PLAN.md` e `RECORD.md` (no modo autônomo, a demanda trivial leva só o `PLAN.md`)
- [ ] Ou demanda trivial no modo assistido, **sem pasta em `.sdd/features/`**, porque: <!-- numa linha, por que nada muda de comportamento. Ex.: "só o texto do README". Fique com um destes dois itens e apague o outro. -->
- [ ] Mudou tela, rota ou fluxo: `VALIDATION.md` com a Execução preenchida e o print de cada caso de interface
- [ ] Configuração, comando ou passo de serviço externo: URL da documentação oficial lida, no `RECORD.md` ou, sem ele, na tabela de evidência (contrato §2)
- [ ] Issue com `audit:required`, ou plano que prevê a auditoria: o resultado do `/auditar`, ou por que não rodou, no `RECORD.md` ou, sem ele, aqui. <!-- Apague se não se aplica. -->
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
