// The header line is fixed by the report template in .sdd/REVIEW-CONTRACT.md ("Relatório").
export const REPORT_HEADER_PREFIX = '🤖 **Revisão por IA**';
export const CHANGES_REQUESTED_MARKER = '**MUDANÇAS NECESSÁRIAS**';
export const APPROVED_MARKER = '**APROVADO**';

export const MISSING_REPORT_MESSAGE =
  'Revisão: relatório não encontrado. A sessão de revisão não terminou ou não escreveu o arquivo.';
export const NO_VERDICT_MESSAGE =
  'Revisão: relatório sem veredito na primeira linha (template do REVIEW-CONTRACT.md).';
export const CHANGES_REQUESTED_MESSAGE =
  'Revisão: MUDANÇAS NECESSÁRIAS. Corrija os achados blocking do comentário no PR.';
export const APPROVED_MESSAGE = 'Revisão: APROVADO.';
