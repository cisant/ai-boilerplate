# Playbook: operação de dados

**Gatilho.** Vai rodar seed, backfill, carga ou correção de dados, em qualquer ambiente.

As regras estão em [`database.md`](../contexts/database.md) §5 e §6 e em
[`release.md`](../contexts/release.md) §3. Aqui fica a ordem. Mudança de esquema é o playbook
[`migracao.md`](migracao.md).

## Quem roda

O agente escreve o script, o teste e roda no banco local. Em ambiente compartilhado, quem roda é
uma pessoa (`database.md` §5): o agente diz o comando, com o dry-run primeiro, e espera a saída.

## Comandos deste projeto

Preencha na primeira execução e mantenha atualizado. Com Prisma, o seed está em
[`database.md`](../contexts/database.md) §7.

| Passo | Comando ou caminho |
|---|---|
| Pasta dos scripts de operação de dados |  |
| Seed do banco local |  |
| Rodar um script em dry-run |  |
| Rodar um script de verdade |  |

## Regras de todo script

- **É código**: versionado, revisado no PR, com teste. Nada de SQL colado num console nem script
  improvisado a cada vez.
- **Dry-run é o padrão.** Sem a opção explícita de escrever, o script só lê e mostra a contagem do
  que seria tocado e uma amostra de identificadores, nunca o dado pessoal.
- **Idempotente**: rodar duas vezes dá o mesmo resultado (filtro pelo que ainda falta, upsert pela
  chave natural).
- **Em lotes limitados, que recomeçam** de onde pararam: lote pela chave (cursor), progresso que
  sobrevive a um reinício, pausa entre lotes, fora do caminho da requisição
  ([`scalability.md`](../contexts/scalability.md) §3).
- **Contagem antes e depois**, das linhas que a operação deve tocar e das que não deve.
- **Dado de produção nunca sai de produção**: nada de dump na máquina local nem colado numa
  ferramenta externa (`security.md` §4).

## Passos

1. **Descreva na issue** o que muda, em quais registros e quantos, e como saber que deu certo.
2. **Escreva o script** na pasta do projeto, com dry-run por padrão.
3. **Teste contra o banco local** com dados semeados: o resultado certo, rodar duas vezes sem
   efeito novo, e interromper no meio e recomeçar sem duplicar.
4. **Abra o PR** com o script, o teste e a contagem esperada.
5. **Rode o dry-run** no ambiente alvo (uma pessoa, se compartilhado) e compare a contagem com a
   esperada. Diferença grande: pare e entenda antes de escrever.
6. **Antes de corrigir dado em ambiente compartilhado**, guarde uma cópia das linhas que serão
   mudadas, no mesmo banco e com o mesmo controle de acesso. A cópia herda a classe e a retenção do
   dado (`security.md` §4) e é apagada no prazo.
7. **Rode de verdade** e confira a contagem depois, das linhas tocadas e das que não deviam mudar.

## Por tipo de operação

- **Seed:** só dado obviamente falso, idempotente, nunca roda em produção. Dado de referência que
  produção precisa (lista de países, papéis iniciais) vai numa migração ou num seed de referência
  separado, também idempotente.
- **Backfill:** o passo 2 do expandir e contrair (`release.md` §3), depois da migração que expande
  e antes da que torna a coluna obrigatória. Preenche só o que falta, então rodar de novo é seguro.
- **Carga de fora:** o arquivo é entrada não confiável, validado com Zod linha a linha
  (`code.md` §6); linha inválida vai para um relatório, nunca para o banco. Dado pessoal recebido
  entra no inventário do `MAP.md` e no registro de tratamento antes da carga.
- **Correção de dado:** a consulta que seleciona os registros é revisada como código, e a causa que
  gerou o dado errado é corrigida no mesmo PR ou numa issue ligada. Correção que vem de incidente
  segue também o [`incidente.md`](incidente.md).

## Registro

- O `RECORD.md` da demanda tem o comando rodado, onde, por quem, e as contagens do dry-run, de antes
  e de depois.
- Um passo que estava errado aqui é corrigido neste playbook no mesmo PR.
