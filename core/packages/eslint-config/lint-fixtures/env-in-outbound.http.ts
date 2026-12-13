export async function loadAllowedPage(url: URL) {
  const response = await fetch(url, { headers: { authorization: process.env['API_TOKEN'] ?? '' } });
  return response.status;
}
