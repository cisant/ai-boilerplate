# Decisões automatizadas sobre pessoas (LGPD art. 20)

Acrescenta ao núcleo, [`security.md`](security.md) §4, o que vale quando o produto decide algo
sobre uma pessoa sem intervenção humana (crédito, preço, aprovação, moderação, perfil), com regra
fixa ou com IA:

- A pessoa é avisada, no momento da decisão, de que ela foi automatizada.
- Os critérios e o procedimento são explicáveis a pedido, em linguagem clara, sem expor segredo
  comercial. Por isso o produto guarda, por decisão, as entradas usadas, a versão da regra ou do
  modelo e o resultado, com a retenção da classe do dado.
- Existe um caminho para pedir revisão, com prazo de resposta, e quem revisa é uma pessoa com poder
  de mudar o resultado. Isso vai além do mínimo da lei, de propósito.
- A decisão exige RIPD antes do código ([`../../lgpd/README.md`](../../lgpd/README.md)).

## Checklist

- [ ] Decisão automatizada sobre pessoa com aviso, explicação guardada por decisão, revisão humana
      e RIPD.
