# `<slug>`: plano

## Problema

## Origem

- **Issue:** `#<n>` (modo autônomo) ou "pedido na conversa" (modo assistido)
- **Design de referência:** `<link>` (obrigatório se houver interface)

## Escopo

- **Dentro:**
- **Fora:**
- **Perguntas abertas do brief que esta demanda toca:**
- **Dependência externa:** `<sistema>` → escolha: `<mock | contorno | esperar>`

## Conhecimento lido

> Os arquivos de `knowledge/`, `DECISIONS/` e `threat-models/` que embasam este plano.

## Critérios de aceite

> Vêm da issue. Cada um é verificado por máquina; os testes são escritos antes do código. Se a
> demanda muda comportamento, as respostas de "O que não pode acontecer" entram ao lado dos de
> `sucesso`, uma linha por pergunta: `não pode`, `duas vezes`, `falha no meio`, `entrada de fora`.
> A que não se aplica fica com o motivo no lugar do teste.

| # | Tipo | Critério (Dado / Quando / Então) | Verificado por |
|---|---|---|---|

## Execução

> Uma demanda, uma branch e um PR. Esta tabela é o escopo que a aprovação autoriza.

| # | Caminho | O que faz | Depende de |
|---|---|---|---|

## Verificação

> Comandos exatos do §6 do contrato.

## Riscos

> As ações de alto risco do contrato §2 que a demanda exige, e se ela leva `gate:human` (§3.2).

## Design

> Apague esta seção, a menos que a mudança crie um padrão novo, uma dependência nova ou um fluxo de
> auth, pagamento ou dado pessoal. Se ela casa com um gatilho do molde
> [`DESIGN.md`](DESIGN.md), o design vai nele, aprovado antes da execução, e esta seção só aponta
> para ele.

- **Opções consideradas:** · **escolhida:**
- **Design:**
- **Segurança:** (o que nunca sai na URL, no log ou no storage)
- **Reversão:**
