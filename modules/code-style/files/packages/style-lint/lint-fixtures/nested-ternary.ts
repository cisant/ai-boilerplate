export function getLabel(count: number) {
  return count === 0 ? 'none' : count === 1 ? 'one' : 'many';
}
