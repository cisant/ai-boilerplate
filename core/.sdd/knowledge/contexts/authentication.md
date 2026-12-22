# Autenticação, sessão e abuso

Acrescenta ao núcleo, [`security.md`](security.md), quem entra e o abuso de rota pública. O cookie de
sessão no navegador é do módulo `web` (`web-security.md` §3). O provedor de identidade é decisão do
projeto, num ADR em `DECISIONS/`; a duração de token e sessão fica no
`NON-FUNCTIONAL-REQUIREMENTS.md` → "Segurança e conformidade". Falta um dos dois: pergunte ao dev.

## §1 Autenticação e sessão

- Autenticação acontece num lugar só; nenhuma rota a reimplementa.
- Token e sessão curtos, revogáveis e trocados quando o privilégio muda. O refresh não pode ser
  reutilizado (replay).
- Senha com hash moderno e caro em memória (argon2id ou scrypt), com sal por registro, nunca hash
  simples (credencial nunca com criptografia reversível, `security.md` §4).
- Login, redefinição de senha e código de uso único têm rate limit **e** trava por conta (§2). A
  resposta não revela se a conta existe.
- Ação sensível (trocar senha ou e-mail, saque, mudar permissão) exige reautenticação ou segundo
  fator.

## §2 Abuso e rate limit

- Rota pública e de autenticação com rate limit por identidade **e** por origem. Operação cara tem
  orçamento próprio. Os valores ficam no `NON-FUNCTIONAL-REQUIREMENTS.md` → "Limites".
- Superfície de enumeração (busca, consulta por identificador, mensagem de erro) não revela se um
  registro existe.

## Checklist

- [ ] Nada de autenticação reimplementado fora do lugar único; senha com argon2id ou scrypt; ação
      sensível com reautenticação (§1).
- [ ] Rota pública ou de login com rate limit; nada revela se um registro existe (§2).
