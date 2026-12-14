// The fixtures carry no React and no Next: these are the types the core's type-aware rules need to
// read the conforming fixtures. The violation fixtures do not depend on them.
declare namespace JSX {
  type Element = { readonly element: string };
  interface IntrinsicElements {
    [element: string]: Record<string, unknown>;
  }
}

declare module 'next/image' {
  export default function Image(props: Record<string, unknown>): JSX.Element;
}

declare module 'next/link' {
  export default function Link(props: Record<string, unknown>): JSX.Element;
}

declare module 'next/script' {
  export default function Script(props: Record<string, unknown>): JSX.Element;
}
