import type { Metadata, Viewport } from "next";

const DESCRIPTION =
  "A connected clinical workspace for skilled nursing and long-term care, with a view for every role. Try the live demo on a fictional 100-resident facility.";
export const metadata: Metadata = {
  metadataBase: new URL("https://facet-care.vercel.app"),
  title: { default: "Facet Care — clinical operations for senior care", template: "%s · Facet Care" },
  description: DESCRIPTION,
  openGraph: { title: "Facet Care — better care begins with a better shift", description: DESCRIPTION, type: "website", siteName: "Facet Care", url: "/" },
  twitter: { card: "summary", title: "Facet Care", description: DESCRIPTION },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#172b49" };

const FONTS =
  "https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:ital,wght@0,400;0,700;1,400&family=Atkinson+Hyperlegible+Mono:wght@400;600&family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,650;12..96,750&display=swap";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="stylesheet" href={FONTS} />
      </head>
      <body>{children}</body>
    </html>
  );
}
