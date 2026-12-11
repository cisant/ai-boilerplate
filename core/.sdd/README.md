# `.sdd/`: como o trabalho acontece aqui

> Você não precisa ler este arquivo para trabalhar. Ele orienta quem abre a pasta pela primeira
> vez; as regras estão em `EXECUTION-CONTRACT.md`.

| | |
|---|---|
| [`EXECUTION-CONTRACT.md`](EXECUTION-CONTRACT.md) | As regras, inclusive os limites do modo autônomo. Leia inteiro. |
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

## Rodar o modo autônomo

O ciclo está em [`../.claude/commands/next.md`](../.claude/commands/next.md) e os limites no §3.2
do contrato. O `/next` trata uma issue por sessão e termina com `NEXT: CONTINUE` ou `NEXT: STOP`
na última linha. O loop roda fora da sessão, de preferência no ambiente isolado do §3.2, e para
quando a última linha não é `NEXT: CONTINUE`:

```sh
for run in $(seq 1 20); do
  out=$(claude -p --permission-mode acceptEdits "/next") || break
  printf '%s\n' "$out"
  [ "$(printf '%s\n' "$out" | tail -n 1)" = 'NEXT: CONTINUE' ] || break
done
```

Antes do primeiro giro, abra `claude` uma vez na pasta do projeto e aceite a confiança na pasta:
sem isso, o `claude -p` ignora o `allow` do `.claude/settings.json` e o `/next` para no passo 0. O
`--permission-mode acceptEdits` libera a escrita de arquivos, que o `-p` recusa sem perguntar; os
comandos continuam presos ao `allow`, e o `guard.mjs` confere cada escrita.

Rode o loop num shell que já tenha o Node do `.nvmrc` no `PATH` (por exemplo depois de `nvm use`,
ou numa imagem com essa versão). O `guard.mjs` recusa `pnpm` com outro Node, e trocar de versão
dentro da sessão pede comando composto, que não casa com o `allow`.

Sem terminal, o `/loop /next` do Claude Code também serve, mas reaproveita a sessão: prefira o
loop de shell.
