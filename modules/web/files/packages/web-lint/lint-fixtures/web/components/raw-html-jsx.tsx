type NoteProps = { html: string };

export function Note({ html }: NoteProps) {
  return <div dangerouslySetInnerHTML={{ __html: html }} />;
}
