# Playbook: resposta a incidente

**Gatilho.** Algo em produção quebrou para usuários, um dado pode ter sido exposto, chegou um
reporte de vulnerabilidade ([`SECURITY.md`](../../../SECURITY.md)) ou um alerta de SLO disparou
([`observability.md`](../contexts/observability.md) §4).

A ordem é **conter, comunicar, corrigir, registrar**. Conter vem antes de entender a causa.

## Papéis

- **Responsável pelo incidente:** uma pessoa, nomeada no primeiro minuto. Decide e comunica; não
  precisa ser quem corrige.
- **O agente** só altera produção com autorização expressa do dev naquele turno (contrato §2), e a
  pressa do incidente não a substitui: lê logs, métricas e código, monta a linha do tempo, propõe a
  contenção e escreve a correção numa branch. Sem a autorização, quem roda o comando em produção é
  uma pessoa.

## 1. Conter

- Pare o dano antes de achar a causa: rollback da última release, kill switch da feature
  ([`release.md`](../contexts/release.md) §1 e §5), credencial revogada, rota desligada.
- Segredo exposto: **revogue e gire primeiro**, depois investigue (`security.md` §3). Apagar o
  commit não basta.
- Preserve a evidência: logs, registros de auditoria e o estado do que foi afetado, antes de
  qualquer limpeza.

## 2. Comunicar

- Abra um canal do incidente e registre ali, com horário, cada decisão e cada ação.
- Avise quem depende do sistema: status para usuários quando o impacto for visível, sem detalhe
  que ajude um atacante.
- **Dado pessoal** (`security.md` §4): avise o encarregado na hora
  ([`../../lgpd/REGISTRO.md`](../../lgpd/REGISTRO.md)). Incidente que pode causar risco ou dano
  relevante aos titulares é comunicado à ANPD e aos titulares (LGPD art. 48) no prazo do
  regulamento da ANPD vigente; quem decide e assina é o controlador com o jurídico, nunca o agente.
  Registre que dados, quantos titulares, a janela e a causa.

## 3. Corrigir

- A correção é uma demanda como outra qualquer (contrato §4): pasta em `.sdd/features/`, branch,
  PR, `pnpm verify`, CI verde. Pressa não pula portão.
- Teste que reproduz a falha antes da correção, para ela não voltar.
- Correção de dados segue o playbook da operação, nunca script improvisado
  ([`release.md`](../contexts/release.md) §3).

## 4. Registrar

- Encerrado o impacto, escreva o postmortem com o molde
  [`postmortem-template.md`](postmortem-template.md) em até 5 dias úteis.
- Cada ação do postmortem vira issue, com dono.
- Se o incidente mostrou uma meta errada ou ausente, corrija o
  [`NON-FUNCTIONAL-REQUIREMENTS.md`](../../NON-FUNCTIONAL-REQUIREMENTS.md) → "Lacunas conhecidas".
