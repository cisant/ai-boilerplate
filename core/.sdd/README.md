# `.sdd/`: como o trabalho acontece aqui

> Você não precisa ler este arquivo para trabalhar. Ele orienta quem abre a pasta pela primeira
> vez; as regras estão em `EXECUTION-CONTRACT.md`.

| | |
|---|---|
| [`EXECUTION-CONTRACT.md`](EXECUTION-CONTRACT.md) | As regras, inclusive o modo autônomo. Leia inteiro. |
| [`PROJECT-BRIEF.md`](PROJECT-BRIEF.md) | O que o produto quer. Mantido por pessoas. |
| [`MAP.md`](MAP.md) | Apps, pacotes, comandos, ambientes, dados pessoais, dívidas conhecidas, onde procurar. |
| [`NON-FUNCTIONAL-REQUIREMENTS.md`](NON-FUNCTIONAL-REQUIREMENTS.md) | As metas em número. Mantido por pessoas. |
| [`REVIEW-CONTRACT.md`](REVIEW-CONTRACT.md) | Como uma mudança é revisada por agente. |
| [`DECISIONS/`](DECISIONS/README.md) | ADRs de plataforma. |
| [`knowledge/`](knowledge/README.md) | Lido por gatilho: código, segurança, escalabilidade, resiliência, observabilidade, release, playbooks. |
| [`threat-models/`](threat-models/README.md) | Um threat model por milestone. |
| [`lgpd/`](lgpd/README.md) | Registro das operações de tratamento, RIPD e encarregado. Mantido por pessoas. |
| [`features/`](features/template/PLAN.md) | Uma pasta por demanda, nomeada pela data de início. Memória, não processo. |
| [`local/`](local/README.md) | Preferências desta máquina. Fora do Git e lidas por último. |

Uma mudança segue o ciclo do §3 do contrato. A fila são as issues do GitHub; `/next` puxa a
próxima. A revisão é feita com `/review` numa sessão que não escreveu o código.
