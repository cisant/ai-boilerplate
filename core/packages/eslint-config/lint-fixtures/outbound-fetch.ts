export async function loadPage(url: string) {
  const response = await fetch(url);
  return response.text();
}
