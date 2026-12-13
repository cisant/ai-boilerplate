export async function loadPage(url: string) {
  const response = await globalThis.fetch(url);
  return response.text();
}
