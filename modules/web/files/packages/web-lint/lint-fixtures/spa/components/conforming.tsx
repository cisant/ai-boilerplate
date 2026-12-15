// An app without next: a plain <img> and <a> to an internal page are fine here, since the Next
// plugin, which would ask for next/image and next/link, lints only the Next apps
type AvatarProps = { name: string };

export function Avatar({ name }: AvatarProps) {
  return (
    <figure>
      <img src="/avatar.png" alt={name} width={64} height={64} />
      <a href="/about">About the team</a>
    </figure>
  );
}
