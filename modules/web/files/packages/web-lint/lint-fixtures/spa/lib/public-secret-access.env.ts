// A Vite public variable goes into the bundle like a NEXT_PUBLIC_ one: a token never goes there
export const readApiToken = () => process.env.VITE_API_TOKEN;
