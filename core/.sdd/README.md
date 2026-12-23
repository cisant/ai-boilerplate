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
| [`features/`](features/template/PLAN.md) | Uma pasta por demanda que muda comportamento, e por toda demanda do modo autônomo (contrato §4), nomeada pela data de início. Memória, não processo. |
| [`local/`](local/README.md) | Preferências desta máquina. Fora do Git e lidas por último. |

Uma mudança segue o ciclo do §3 do contrato. A fila são as issues do GitHub; `/next` puxa a
próxima. A revisão é feita com `/review` numa sessão que não escreveu o código.

## Rodar o modo autônomo

O ciclo está em [`../.claude/commands/next.md`](../.claude/commands/next.md) e os limites no §3.2
do contrato. O `/next` trata uma issue por sessão e termina com `NEXT: CONTINUE` ou `NEXT: STOP`
na última linha. O loop roda fora da sessão, de preferência no ambiente isolado do §3.2, com o
orçamento por issue da "Forma de trabalho" do brief (horas de relógio e custo em dólares):

```sh
pnpm next:loop --hours 2 --cost 5
```

O [`scripts/next-loop.mjs`](../scripts/next-loop.mjs) abre uma sessão nova do `claude -p` por
issue e segue enquanto a última linha for `NEXT: CONTINUE`. Ele para em `NEXT: STOP` (código 0), e
também numa sessão que termina com código diferente de zero, que estoura o tempo ou que termina sem
veredito (código 1). Para ainda depois de `--runs` giros (padrão 20). A issue com `gate:assisted`
fica fora do loop: peça-a numa sessão aberta.

O tempo e o `--max-budget-usd` são o teto rígido, fora do modelo. O tempo é um timer do próprio
script, que encerra a sessão e o que ela abriu, sem depender do `timeout` do GNU coreutils. O
`--append-system-prompt` mostra ao modelo o início e os limites, para ele decidir se ainda cabe uma
tentativa. Uma sessão encerrada por um deles deixa a issue em `status:in-progress`; o próximo
`/next` a marca como bloqueada por orçamento (passo 0 do `next.md`). O `--max-budget-usd` conta o
custo das chamadas ao modelo; confira na documentação do Claude Code como ele se comporta com o seu
tipo de login.

Antes do primeiro giro, abra `claude` uma vez na pasta do projeto e aceite a confiança na pasta:
sem isso, o `claude -p` ignora o `allow` do `.claude/settings.json` e o `/next` para no passo 0. O
`--permission-mode acceptEdits` libera a escrita de arquivos, que o `-p` recusa sem perguntar; os
comandos continuam presos ao `allow`, e o `guard.mjs` confere cada escrita.

O loop define `NEXT_LOOP_UNATTENDED=1` em cada sessão. Com ela, o `guard.mjs` pergunta pelos
comentários de issue e por qualquer `gh api`, que com o dev presente passam direto, e no `-p` a
pergunta vira recusa: texto de terceiros não chega ao `/next` (contrato §3.2, "Permissões"). De
`pnpm install`, só `pnpm install --frozen-lockfile` passa, com ou sem a variável. Para
rodar uma sessão à mão sem ninguém olhando, defina a variável:
`NEXT_LOOP_UNATTENDED=1 claude -p --permission-mode acceptEdits "/next"`.

O Node certo não depende do shell. Se o ativo está fora do `.nvmrc` e do `engines`, o hook
`node-env.mjs` (SessionStart) procura um Node compatível já instalado por nvm, fnm, volta, mise ou
asdf e o põe à frente do `PATH` de toda a sessão (`CLAUDE_ENV_FILE`). Os comandos continuam
`pnpm verify`, que casa com o `allow`. Sem Node compatível instalado, nada é instalado sozinho: a
sessão para como problema do ambiente e diz a versão e o comando de instalação do gerenciador
encontrado (`nvm install 22`, por exemplo). Numa imagem com a versão certa, nada disso entra.

O hook `boilerplate-update.mjs` (SessionStart) avisa, no fim da primeira resposta da sessão, quando o
boilerplate mudou no core ou num módulo deste projeto. Só avisa: quem atualiza é o `/update`, quando
você o rodar. Usa o `gh`, e sem rede, sem acesso ou em dia fica em silêncio. No loop, não roda.
