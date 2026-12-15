export type QuoteSummary = { id: string };

export function getId(quote: QuoteSummary) {
  return quote.id;
}
