// accessibility.md §1: the page does not declare its language
type LayoutProps = { children: JSX.Element };

export default function RootLayout({ children }: LayoutProps) {
  return (
    <html>
      <body>{children}</body>
    </html>
  );
}
