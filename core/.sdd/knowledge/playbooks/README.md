# Playbooks: receitas para demandas recorrentes

Quando uma demanda casa com o gatilho de um playbook, **leia o playbook antes de explorar código**.
Ele tem o mapa completo (arquivos a tocar, ordem, armadilhas validadas), escrito a partir do código
real. Se o código divergir do playbook, **atualize o playbook no mesmo PR**.

## Índice

| Playbook | Gatilho |
|---|---|
| [`incidente.md`](incidente.md) | Algo quebrou em produção, um dado pode ter vazado, chegou um reporte de vulnerabilidade ou um alerta de SLO disparou |
| [`postmortem-template.md`](postmortem-template.md) | Um incidente encerrou o impacto (molde, copiado para a pasta da demanda) |
| [`teste-de-restauracao.md`](teste-de-restauracao.md) | Chegou a data da próxima restauração testada, vai rodar migração irreversível ou mudou a forma de backup |{{MODULE_PLAYBOOK_ROWS}}

Os módulos aplicados acrescentam playbooks (ex.: os de migração e de operação de dados do módulo
`database`) e a linha deles neste índice. Num projeto já aplicado, o módulo e a linha chegam pelo
[`/update`](../../../.claude/commands/update.md).

## Como manter

- Demanda que se repetiu duas vezes vira playbook.
- Cada playbook lista **arquivos e comandos exatos**, não descrições genéricas.
- Operação de dados (migração, seed, carga) tem playbook antes da primeira execução: nada de script
  improvisado a cada vez.
