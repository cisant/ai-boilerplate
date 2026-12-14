# Acessibilidade

Toda superfície que o usuário vê é usável por qualquer pessoa: com teclado, leitor de tela, zoom ou
um aparelho em condição ruim. O componente nasce acessível no design system
([`design-system.md`](design-system.md)); a feature não pode quebrar isso.

**Meta:** WCAG 2.2 nível AA, salvo outra na linha "Meta de acessibilidade" de
[`NON-FUNCTIONAL-REQUIREMENTS.md`](../../NON-FUNCTIONAL-REQUIREMENTS.md) → "Compatibilidade".
Cobre a Lei Brasileira de Inclusão (Lei 13.146/2015, art. 63) e o European Accessibility Act para
quem vende na União Europeia.

Princípios: **semântica primeiro, ARIA por último**: o elemento nativo já traz papel, estado e
teclado. **Teclado é o piso**: o que não se faz com teclado está quebrado. **Nada só por um canal**:
cor, posição ou forma nunca é o único sinal. **Acessibilidade é requisito, não fase.**

Cada seção diz **o que o lint garante**: o conjunto recomendado do `eslint-plugin-jsx-a11y-x` (as
regras `jsx-a11y-x/*`, testadas pelo próprio plugin), que o `packages/web-lint` liga nos apps de
`apps/`, com a prova de que chega a todo app em
[`packages/web-lint/lint-fixtures/`](../../../packages/web-lint/web-lint.test.ts). O lint lê o JSX
escrito; o que depende do que aparece na tela (contraste, ordem do foco, anúncio) é julgamento e
teste (§7). Regra que atrapalha um caso legítimo muda aqui e no lint, no mesmo PR.

## §1 Estrutura e semântica

- O elemento que diz o que é: `button` para ação, `a` para navegação, lista para lista, heading
  para hierarquia, tabela para dado tabular.
- `div` ou `span` com clique é defeito: falta papel, foco e ativação por teclado.
- **Headings formam um sumário**: um título por página, sem pular nível, nunca escolhido pelo
  tamanho da fonte.
- Landmarks (`header`, `nav`, `main`, `footer`) existem, com um `main` só.
- Toda página tem título único e descritivo, e o idioma do conteúdo declarado.

**Lint:** `aria-role`, `aria-props`, `aria-proptypes`, `aria-unsupported-elements`,
`role-has-required-aria-props`, `role-supports-aria-props`, `no-redundant-roles`,
`no-interactive-element-to-noninteractive-role`, `no-noninteractive-element-to-interactive-role`,
`heading-has-content`, `html-has-lang`, `scope`.

## §2 Teclado e foco

- **Todo elemento interativo é alcançável e operável por teclado**, na ordem visual.
- **O foco está sempre visível.** Nunca remova o indicador sem pôr outro com contraste, em
  qualquer fundo.
- Sem armadilha: tudo em que se entra pelo teclado, se sai pelo teclado.
- **Diálogo:** o foco entra ao abrir, fica preso dentro enquanto aberto, volta para quem abriu ao
  fechar, e `Esc` fecha.
- Depois de troca de rota ou de conteúdo, o foco vai para um lugar que faz sentido, não se perde no
  topo.
- Widget próprio (menu, combobox, abas, árvore) implementa as teclas do padrão, ou usa o componente
  do design system.
- Link para pular ao conteúdo quando há navegação repetida.

**Lint:** `click-events-have-key-events`, `mouse-events-have-key-events`,
`interactive-supports-focus`, `no-noninteractive-element-interactions`,
`no-static-element-interactions`, `no-noninteractive-tabindex`, `tabindex-no-positive`,
`aria-activedescendant-has-tabindex`, `no-access-key`, `no-autofocus`.

## §3 Formulários

- **Todo campo tem label associado no código.** Placeholder não é label.
- Obrigatório, inválido e desabilitado são comunicados no código, não só no visual.
- **Erro** identificado em texto, ligado ao campo, dizendo como corrigir, e anunciado quando
  aparece. Borda vermelha sozinha não basta.
- Grupo de rádios ou checkboxes tem rótulo de grupo.
- Nunca bloqueie colar; nenhuma restrição invisível de entrada.
- `autocomplete` nos campos de dado pessoal.

**Lint:** `label-has-associated-control`, `autocomplete-valid`.

## §4 Conteúdo e mídia

- Imagem com significado tem descrição do significado; decorativa fica oculta para tecnologia
  assistiva.
- **Botão só com ícone tem nome acessível.**
- Texto de link e botão descreve o destino fora de contexto: nada de "clique aqui" nem três "leia
  mais" na mesma página.
- Vídeo e áudio gravados têm legenda; nada de som em autoplay.
- Texto é texto, nunca imagem de texto.

**Lint:** `alt-text`, `img-redundant-alt`, `anchor-has-content`, `anchor-is-valid`,
`iframe-has-title`, `media-has-caption`.

## §5 Visual

- **Contraste** da meta: 4,5:1 para texto normal, 3:1 para texto grande, bordas de controles,
  indicador de foco e gráficos com significado.
- **Cor nunca carrega significado sozinha**: junte texto, ícone ou padrão. Vale para status,
  validação e séries de gráfico.
- O layout aguenta zoom de 200% e largura de 320 px sem perder conteúdo nem função, e sem rolagem
  horizontal do corpo.
- `prefers-reduced-motion` respeitado; nada pisca rápido.
- Nada importante só no hover; o conteúdo do hover também se alcança e se fecha por teclado.

**Lint:** `no-distracting-elements` (`marquee` e `blink`).

## §6 Comportamento dinâmico

- **Anuncie o que muda fora do fluxo** (resultado assíncrono, toast, resumo de validação, fim de
  carregamento) numa live region educada. Anunciar tudo é tão ruim quanto não anunciar nada.
- Estados de carregamento e vazio perceptíveis para tecnologia assistiva.
- O que se move, atualiza sozinho ou expira pode ser pausado, estendido ou parado.
- Oculto é oculto para todos: elemento fora da tela que ainda recebe foco é bug.

## §7 Testes

- **O lint é a primeira camada**, no `pnpm verify`: pega no código o que é estático (as linhas
  **Lint:** acima) e nada do que só aparece rodando.
- **Checagem automática** (axe ou equivalente, no navegador) pega mais ou menos um terço dos
  problemas: necessária, não suficiente. Ela entra na CI quando o projeto escolhe uma ferramenta de
  teste no navegador; até lá, as passadas manuais abaixo são a única evidência. Com o módulo
  `playwright`, cada teste de tela roda o axe com as regras de WCAG 2.2 AA (`playwright.md` §3), no
  `pnpm test:e2e`, no `pnpm verify` e no job `playwright` do CI, e a validação real do `/next` roda
  o axe na mesma página do print.
- Teste de componente busca por papel e nome acessível (`getByRole`): testa o contrato de
  acessibilidade e o comportamento juntos.
- **Passada manual por teclado** em toda demanda de interface: ordem e visibilidade do foco.
- **Passada com leitor de tela** em fluxo novo e em widget próprio.

## Checklist

- [ ] Elemento interativo novo é nativo, alcançável e operável por teclado, com foco visível (§1, §2).
- [ ] Campo novo com label associado; erro ligado ao campo e anunciado (§3).
- [ ] Botão só com ícone e imagem com significado têm nome acessível (§4).
- [ ] Nenhum significado só por cor; contraste na meta (§5).
- [ ] Diálogo controla o foco (entra, fica preso, volta) e fecha com `Esc` (§2).
- [ ] Mudança assíncrona anunciada (§6).
- [ ] A checagem automática passa, se o projeto a tem; a passada só com teclado foi feita de fato
      (§7).
