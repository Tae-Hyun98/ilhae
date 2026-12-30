export function groupAmount(value: string): string {
  return value.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}
export function parseAmount(value: string, previous: string): string {
  const raw = value.replaceAll(",", "").replace(/^0+(?=\d)/, "");
  return /^\d{0,9}$/.test(raw) ? raw : previous;
}
