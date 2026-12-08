# `.sdd/local/`: suas preferências, só nesta máquina

> Tudo nesta pasta, exceto este arquivo, fica fora do Git. Nada do que você escrever aqui chega ao
> repositório, a um PR ou a outra pessoa.

O agente lê esta pasta **por último**, depois de `AGENTS.md`, contrato, mapa e brief (contrato §1).

## O que vai aqui

Um `.md` por assunto, com o nome do assunto: `PREFERENCIA-DE-BRANCH.md`, `AMBIENTE.md`. Diretivas
em bullets, no imperativo, uma por linha.

```markdown
# Preferência de branch

- Ao criar a branch de uma demanda, use `ana/<numero>-<slug>` em vez de `feat/<numero>-<slug>`.
```

## O que uma preferência pode mudar

Ela **vence onde o repositório deixa a escolha em aberto**: prefixo de branch, nível de explicação,
a ordem de um relatório.

Ela **não** sobrescreve um requisito: os portões e o modo autônomo, os artefatos, os comandos de
validação, as armadilhas, o idioma. O §2 do contrato é o teto. Uma preferência que tenta desligar
uma regra do time é **recusada em voz alta**.
