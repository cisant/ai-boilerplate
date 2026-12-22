# Playbook: teste de restauração de backup

**Gatilho.** Chegou a data da próxima restauração testada
([`NON-FUNCTIONAL-REQUIREMENTS.md`](../../NON-FUNCTIONAL-REQUIREMENTS.md) → "Disponibilidade e
recuperação"), vai rodar uma migração irreversível ([`release.md`](../contexts/release.md) §3), ou
mudou o banco, o provedor ou a forma de backup.

Backup que nunca foi restaurado não é backup. O teste prova três coisas: o backup existe, volta
inteiro, e volta dentro do RTO com perda dentro do RPO.

## Quem roda

Uma pessoa com acesso ao backup. O agente não roda a restauração nem recebe credencial de produção,
porque o dado restaurado é de produção (`security.md` §4): ele prepara o roteiro, confere o
resultado e escreve o registro.

## Comandos deste projeto

Preencha na primeira execução e mantenha atualizado; sem isto, cada teste é improviso.

| Passo | Comando ou console |
|---|---|
| Listar backups disponíveis |  |
| Restaurar num ambiente isolado |  |
| Conferir integridade |  |
| Destruir o ambiente restaurado |  |

## Passos

1. **Escolha o backup** mais recente que a rotina gerou sozinha, não um feito para o teste.
2. **Restaure num ambiente isolado**, sem acesso público e com o mesmo controle de acesso de
   produção, porque o dado é de produção. Nunca sobre produção, nunca em desenvolvimento ou staging
   compartilhado (`security.md` §4: lá só com ADR e mascaramento).
3. **Cronometre** do início da restauração até a aplicação responder: esse é o RTO medido.
4. **Meça a perda:** a diferença entre o horário do registro mais recente restaurado e o horário do
   backup. Esse é o RPO medido.
5. **Confira a integridade:** contagem das tabelas ou coleções principais contra produção no
   horário do backup, migrações na versão esperada, e a aplicação apontada para o restaurado
   cumprindo uma jornada crítica de ponta a ponta.
6. **Destrua o ambiente restaurado** e confira que nenhuma cópia ficou (disco, snapshot, dump
   local).

## Registro

- Atualize as linhas "Última restauração testada" e "Próxima restauração testada" do
  [`NON-FUNCTIONAL-REQUIREMENTS.md`](../../NON-FUNCTIONAL-REQUIREMENTS.md) com a data, o RTO e o
  RPO medidos, e a data da próxima.
- Abra a issue do próximo teste com a data no título, para ele não depender de memória.
- Falhou ou estourou a meta: a lacuna entra em "Lacunas conhecidas" do mesmo arquivo, com issue
  para corrigir. Um backup que não volta é incidente ([`incidente.md`](incidente.md)).
- Um passo que estava errado aqui é corrigido neste playbook no mesmo PR.
