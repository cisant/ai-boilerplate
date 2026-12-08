# Architecture Decision Records

ADRs de plataforma: decisões que uma demanda **sem relação** erraria por não conhecer. ADRs que só
importam a uma demanda ficam no `DECISIONS/` da pasta dela.

## Nome

`ADR-<AAAA-MM-DD>-<slug>.md`. A data é a do início da demanda que tomou a decisão. A listagem do
diretório é o índice: não mantenha tabela manual aqui.

## Conteúdo

Use o molde [`../features/template/DECISIONS/ADR-template.md`](../features/template/DECISIONS/ADR-template.md):
decisão, problema que resolve, alternativas, motivos, consequências e referências. **Sem campo
`Status:`.** Se um ADR posterior substitui ou refina um anterior, escreva essa relação no conteúdo,
com link.

Requisito de segurança de [`knowledge/contexts/security.md`](../knowledge/contexts/security.md) só
se desvia por ADR aprovado pelo dev, nunca por comentário no código.
