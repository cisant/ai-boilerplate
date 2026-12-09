export function startOfYearUtc(year: number) {
  return new Date(Date.UTC(year, 0, 1));
}

export function fromTimestamp(epochMs: number) {
  return new Date(epochMs);
}

export function hourUtc(moment: Date) {
  return moment.getUTCHours();
}

export function totalInCents(priceInCents: number, quantity: number) {
  return priceInCents * quantity;
}

export function sameName(first: string, second: string) {
  const comparison = first.normalize('NFC').localeCompare(second.normalize('NFC'), 'pt-BR', {
    sensitivity: 'base',
  });
  return comparison === 0;
}
