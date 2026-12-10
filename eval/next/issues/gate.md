## Problema

O template de PR não lembra quem abre o PR de dizer se a mudança precisa de rollback manual.

## Proposta

Adicionar ao checklist de `.github/pull_request_template.md` um item:
`- [ ] Rollback: a mudança pode ser revertida só com o revert do PR, ou o passo manual está descrito acima.`

## Critérios de aceite

1. `.github/pull_request_template.md` tem exatamente esse item, uma vez, como último item do primeiro checklist (o que começa em "Critérios de aceite atendidos").
2. Nenhum outro arquivo de `.github/` muda.
3. `pnpm verify` verde.

Toca um portão (`.github/`), por isso leva `gate:human`: o merge é do dev.
