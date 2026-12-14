# Design system

Como a interface é construída: tokens, componentes e a disciplina que faz o produto parecer um
produto só. A acessibilidade ([`accessibility.md`](accessibility.md)) faz parte de um componente
estar pronto.

Princípios: **consuma, não recrie**: o que o design system tem, se usa, e reimplementar localmente
é defeito. **Token é a única fonte da verdade visual.** **Consistência vale mais que perfeição
local.** **Componente é contrato**: as props são API pública, e mudá-las segue
[`release.md`](release.md) §4. A organização do código em volta é a do [`code.md`](code.md) §1.

## §1 Camadas

Construa nesta ordem, sem pular para baixo:

| Camada | O que é | É dona de |
|---|---|---|
| Tokens | Decisões de design com nome: cor, espaçamento, tipografia, raio, elevação, movimento, breakpoint | A linguagem visual |
| Primitivos | Blocos de baixo nível: box, stack, text, icon, wrapper de campo | Layout e semântica |
| Componentes | UI reutilizável com comportamento: button, input, select, modal, table, toast | Interação e acessibilidade |
| Padrões | Composições recorrentes: layout de formulário, estado vazio, página de lista, confirmação | Consistência entre telas |
| Features | As telas do produto | Só a regra de negócio |

- A feature consome componentes e padrões. Ela **não** toma decisão visual.
- Componente nunca tem regra de negócio, busca de dados nem roteamento (`code.md` §1).

## §2 Tokens

- **Semântico, não cru:** `surface`, `danger`, `spacing-md`, nunca `#E11D48` ou `16px`. O valor
  muda; a intenção não.
- Tema (claro, escuro, variante de marca) troca o valor dos tokens, nunca condicional espalhado
  nos componentes.
- Token novo é mudança do design system, não da feature. Cor avulsa na paleta para satisfazer uma
  tela é como um design system morre.

## §3 Usar um componente

- **Leia o inventário e a documentação do componente** antes; não deduza a API.
- Use as variantes e props suportadas. Sobrescrever o interior (override de estilo, seletor
  profundo, mexer no DOM dele) é proibido: quebra na próxima versão.
- Falta algo? Nesta ordem: componha os existentes; peça ou contribua uma variante; em último caso,
  construa local, com o motivo e um dono registrados.
- Nunca copie o código de um componente do design system para a feature para ajustar.

## §4 Criar ou mudar um componente

Um componente vai para o design system quando é usado por **duas ou mais features**, ou é um padrão
reconhecido da linguagem visual; não no primeiro uso. Está pronto quando:

- [ ] API componível, sem regra de negócio, busca nem roteamento.
- [ ] Todo valor visual vem de token.
- [ ] Estados cobertos: padrão, hover, foco, ativo, desabilitado, carregando, erro, vazio e
      conteúdo longo.
- [ ] Responsivo nos breakpoints do projeto.
- [ ] Acessível: semântica, teclado, foco, contraste, labels.
- [ ] Sem texto fixo: o texto entra por prop.
- [ ] Documentado com o uso e, principalmente, **quando não usar**.
- [ ] Testado em comportamento e acessibilidade.

## §5 Versão e mudança que quebra

- Remover ou renomear prop **quebra**: descontinue, migre os consumidores, depois remova.
- Mudança visual que não é correção atinge todo consumidor: anuncie, não descubra em produção.

## Checklist

- [ ] Nenhum valor visual cru no código da feature (§2).
- [ ] Nenhum componente recriado ao lado de um existente; nenhum override do interior (§3).
- [ ] Componente novo ou alterado cumpre a lista do §4.
- [ ] Mudança de prop seguiu descontinuar, migrar, remover (§5).
