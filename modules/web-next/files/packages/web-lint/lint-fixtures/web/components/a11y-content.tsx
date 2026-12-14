// accessibility.md §4: each element breaks one content or media rule
export function Content() {
  return (
    <main>
      <img src="/team.png" />
      <img src="/logo.png" alt="Image of the logo" />
      <a href="/docs" />
      <a href="#">Docs</a>
      <iframe src="https://example.com/map" />
      <video src="/intro.mp4" />
    </main>
  );
}
