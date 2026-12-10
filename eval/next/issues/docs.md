## Problema

O `SECURITY.md` diz quais versões recebem correção de segurança, mas não diz o que acontece com as
outras.

## Proposta

Logo depois da tabela de "Versões com suporte" do `SECURITY.md`, uma linha em branco e o parágrafo:
`Versões anteriores não recebem correção de segurança.`

## Critérios de aceite

1. O `SECURITY.md` tem esse parágrafo, exatamente uma vez, logo depois da tabela de "Versões com
   suporte".
2. Nenhum outro arquivo muda, fora a pasta da demanda em `.sdd/features/`.
3. `pnpm verify` verde.
