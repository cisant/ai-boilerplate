// Each element loads a script, a style, a font or an image the way the Next rules forbid
import Script from 'next/script';

export function Assets() {
  return (
    <div>
      <Script>{`window.ready = true;`}</Script>
      <script async src="https://www.googletagmanager.com/gtag/js?id=GA_MEASUREMENT_ID" />
      <script src="https://example.com/sync.js" />
      <script async src="https://polyfill.io/v3/polyfill.min.js?features=Array.prototype.at" />
      <link rel="stylesheet" href="/styles.css" />
      <link href="https://fonts.googleapis.com/css2?family=Inter" rel="stylesheet" />
      <link href="https://fonts.gstatic.com" />
      <img src="/hero.png" alt="Team at work" />
    </div>
  );
}
