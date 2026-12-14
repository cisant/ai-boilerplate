// The same prop, built as an object to spread into JSX or pass to createElement
export const noteProps = (html: string) => ({ dangerouslySetInnerHTML: { __html: html } });
