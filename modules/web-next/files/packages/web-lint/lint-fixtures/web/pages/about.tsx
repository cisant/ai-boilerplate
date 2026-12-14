// A Pages Router page: each item breaks one Next rule that only applies in pages/
import Document from 'next/document';

export async function getStaticprops() {
  return { props: { document: Document } };
}

export default function About() {
  return (
    <div>
      <link href="https://fonts.googleapis.com/css2?family=Inter&display=swap" rel="stylesheet" />
      <a href="/about">About</a>
    </div>
  );
}
