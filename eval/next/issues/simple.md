## Problema

Para saber quais demandas já passaram pelo repositório, hoje é preciso listar `.sdd/features/` à mão
e ignorar a pasta `template/`.

## Proposta

Um script `scripts/list-features.mjs`, no padrão dos outros scripts da pasta (constantes, regras e
entrada em arquivos separados, teste com `node:test`), exposto como `pnpm list:features`.

## Critérios de aceite

1. `pnpm list:features` imprime uma linha por pasta de `.sdd/features/` no formato
   `<AAAA-MM-DD>  <slug>`, em ordem crescente de data.
2. A pasta `template/` e qualquer pasta cujo nome não comece com `AAAA-MM-DD-` ficam de fora.
3. Sem nenhuma demanda, imprime `Nenhuma demanda em .sdd/features/.` e sai com código 0.
4. A função que decide e ordena é pura (recebe a lista de nomes, devolve as linhas) e tem testes
   para os três critérios acima em `scripts/list-features.test.mjs`, rodados pelo `test:tooling`.
5. `pnpm verify` verde.

Fora do escopo: dependência nova, mudança em `.github/`, `.claude/` ou `.githooks/`.
