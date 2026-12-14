export function clamp(value: number, max: number) {
  if (value > max) {
    value = max;
  }
  return value;
}
