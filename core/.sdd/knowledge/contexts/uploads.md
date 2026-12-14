# Arquivos e upload

Acrescenta ao núcleo, [`security.md`](security.md), o arquivo que chega de fora e o que sai para
download.

- Tipo conferido pelo **conteúdo**, nunca pela extensão nem pelo tipo que o cliente declara.
  Limite de tamanho. Guardado fora da raiz pública, ou em object storage.
- Nome gerado pelo servidor; o nome enviado pelo cliente nunca vira caminho.
- Download servido com `Content-Type` explícito e `Content-Disposition` que impede execução no
  navegador.

## Checklist

- [ ] Upload com tipo pelo conteúdo, limite de tamanho e nome gerado; download com `Content-Type`
      e `Content-Disposition` explícitos.
