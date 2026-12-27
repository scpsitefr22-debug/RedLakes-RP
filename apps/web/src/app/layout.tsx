import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { RouteChrome } from "@/components/layout/RouteChrome";
import { siteConfig } from "@/config/site";

// Signalétique condensée pour les titres, Plex (la typo des documents
// techniques) pour le texte et les données : un site qui se lit comme les
// archives internes d'un site de confinement.
const signage = localFont({
  src: [
    { path: "../fonts/barlow-condensed-500.woff2", weight: "500", style: "normal" },
    { path: "../fonts/barlow-condensed-600.woff2", weight: "600", style: "normal" },
    { path: "../fonts/barlow-condensed-700.woff2", weight: "700", style: "normal" },
    { path: "../fonts/barlow-condensed-800.woff2", weight: "800", style: "normal" },
  ],
  variable: "--font-signage",
  display: "swap",
});

const body = localFont({
  src: [
    { path: "../fonts/ibm-plex-sans.woff2", weight: "400 700", style: "normal" },
  ],
  variable: "--font-body",
  display: "swap",
});

const code = localFont({
  src: [
    { path: "../fonts/ibm-plex-mono-400.woff2", weight: "400", style: "normal" },
    { path: "../fonts/ibm-plex-mono-500.woff2", weight: "500", style: "normal" },
    { path: "../fonts/ibm-plex-mono-600.woff2", weight: "600", style: "normal" },
  ],
  variable: "--font-code",
  display: "swap",
});

// Police à empattements pour la lecture longue (dossiers, présentation) :
// le site se lit comme un vrai rapport, pas comme une interface.
const reading = localFont({
  src: [
    { path: "../fonts/source-serif-4.woff2", weight: "400 600", style: "normal" },
    { path: "../fonts/source-serif-4-italic.woff2", weight: "400 600", style: "italic" },
  ],
  variable: "--font-reading",
  display: "swap",
  adjustFontFallback: "Times New Roman",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.siteUrl),
  title: {
    default: "REDLAKES RP — Encyclopédie SCP Officielle",
    template: "%s | REDLAKES RP",
  },
  description:
    "Serveur Minecraft Java de jeu de rôle SCP. Le Site-12, sous une base militaire de RedLakes.",
  // Image : app/opengraph-image.jpg (source : scripts/apercu-partage.html).
  openGraph: { siteName: "REDLAKES RP", locale: "fr_FR", type: "website" },
  twitter: { card: "summary_large_image" },
  keywords: ["SCP", "REDLAKES", "Roleplay", "Minecraft", "Site-12", "AEGIS"],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="fr"
      className={`${signage.variable} ${body.variable} ${code.variable} ${reading.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <RouteChrome>{children}</RouteChrome>
      </body>
    </html>
  );
}
