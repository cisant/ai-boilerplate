export function assertPositive(amount: number) {
  if (amount <= 0) throw new Error('Amount must be positive');
}
