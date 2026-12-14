import Image from 'next/image';
import Link from 'next/link';
import Script from 'next/script';

type ProfileProps = { name: string; open: () => void };

export function Profile({ name, open }: ProfileProps) {
  return (
    <section aria-labelledby="profile-title">
      <h2 id="profile-title">{name}</h2>
      <Image src="/avatar.png" alt={name} width={64} height={64} />
      <Link href="/about">About the team</Link>
      <a href="https://example.com/help">Help center</a>
      <label htmlFor="email">Email</label>
      <input id="email" type="email" autoComplete="email" />
      <button type="button" onClick={open}>
        Open profile
      </button>
      <Script id="profile-ready" strategy="afterInteractive">{`window.profileReady = true;`}</Script>
    </section>
  );
}
