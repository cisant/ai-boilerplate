// The Pages Router document: each item breaks one Next rule of pages/_document
import Document, { Head, Html, Main, NextScript } from 'next/document';
import NextHead from 'next/head';

export default class AppDocument extends Document {
  render() {
    return (
      <Html lang="en">
        <Head>
          <title>App</title>
        </Head>
        <Head />
        <NextHead />
        <body>
          <style jsx>{`
            body {
              margin: 0;
            }
          `}</style>
          <Main />
          <NextScript />
        </body>
      </Html>
    );
  }
}
