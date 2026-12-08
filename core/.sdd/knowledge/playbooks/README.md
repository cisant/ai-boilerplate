# Playbooks: receitas para demandas recorrentes

Quando uma demanda casa com o gatilho de um playbook, **leia o playbook antes de explorar código**.
Ele tem o mapa completo (arquivos a tocar, ordem, armadilhas validadas), escrito a partir do código
real. Se o código divergir do playbook, **atualize o playbook no mesmo PR**.

## Índice

| Playbook | Gatilho |
|---|---|

## Como manter

- Demanda que se repetiu duas vezes vira playbook.
- Cada playbook lista **arquivos e comandos exatos**, não descrições genéricas.
- Operação de dados (migração, seed, carga) tem playbook antes da primeira execução: nada de script
  improvisado a cada vez.
