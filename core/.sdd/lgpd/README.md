# LGPD: documentos formais

O lado de engenharia da LGPD (classificação, coleta mínima, retenção, direitos do titular) está em
[`security.md` §4](../knowledge/contexts/security.md), e o das decisões automatizadas em
[`automated-decisions.md`](../knowledge/contexts/automated-decisions.md). Esta pasta
guarda o que a lei pede **por escrito**, preenchido por pessoas.

> Molde de engenharia, não parecer jurídico. Quem responde pelo conteúdo é o controlador, com o
> encarregado e o jurídico.

| Documento | Lei | Quando é obrigatório |
|---|---|---|
| [`REGISTRO.md`](REGISTRO.md): registro das operações de tratamento | art. 37 | Sempre que o produto trata dado pessoal. Uma linha por atividade (finalidade), atualizada no PR que cria ou muda a atividade |
| [`RIPD-template.md`](RIPD-template.md): relatório de impacto | art. 38 | Antes de começar um tratamento de alto risco (gatilhos abaixo), copiado para `RIPD-<slug>.md` |
| Contato do encarregado | art. 41 | Sempre: identidade e contato publicados no produto, num lugar fácil de achar. Registrado no cabeçalho do `REGISTRO.md` |
| Política ou aviso de privacidade | art. 9 | Sempre que o produto trata dado pessoal, publicada no produto. Diz, por atividade do `REGISTRO.md`, a finalidade, o que é coletado e por quanto tempo fica guardado, e **cada terceiro que recebe dado pessoal**, inclusive o provedor de modelo de linguagem: o que é enviado a ele e a retenção dele. Atualizada no PR que acrescenta o terceiro |

## Gatilhos do RIPD

O tratamento precisa de RIPD aprovado **antes do código** quando:

- trata dado **sensível** ou de **criança ou adolescente** em volume relevante;
- toma **decisão automatizada** que afeta a pessoa (crédito, preço, aprovação, moderação, perfil),
  com ou sem IA (`automated-decisions.md`, art. 20);
- **monitora** pessoas de forma sistemática (localização, comportamento, perfil de consumo);
- usa **legítimo interesse** como base legal para dado pessoal que não é trivial;
- manda dado pessoal para um **terceiro com finalidade nova**, ou para fora do país;
- usa tecnologia nova sobre dado pessoal (modelo de IA treinado ou alimentado com ele).

O design doc da demanda ([`DESIGN.md`](../features/template/DESIGN.md)) aponta o RIPD; a demanda
leva `gate:human` (dado pessoal sensível, contrato §3.2).

## Quem preenche

Pessoas: o dono do produto com o encarregado. O agente pode montar um rascunho **só com o que o
repositório prova** (campos do inventário em `MAP.md` → "Dados pessoais", integrações, ADRs de
terceiros) e deixa vazio o que não sabe: base legal, finalidade e avaliação de risco são decisões
humanas, nunca palpite.
