// next/script does not go inside next/head
import Head from 'next/head';
import Script from 'next/script';

export function Analytics() {
  return (
    <Head>
      <Script src="https://example.com/analytics.js" />
    </Head>
  );
}
