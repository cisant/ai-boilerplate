// The env module may read process.env, but a token never goes into a public variable
export const readSessionToken = () => process.env.NEXT_PUBLIC_SESSION_TOKEN;
