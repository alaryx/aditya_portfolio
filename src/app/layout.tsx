import type { Metadata, Viewport } from "next";
import { Manrope, IBM_Plex_Mono } from "next/font/google";

import { siteUrl } from "@/lib/format";
import { getProfile, getSettings } from "@/lib/services/public";
import "./globals.css";

const manrope = Manrope({ variable: "--font-manrope", subsets: ["latin"], display: "swap" });
const ibmPlexMono = IBM_Plex_Mono({ variable: "--font-ibm-plex-mono", subsets: ["latin"], weight: ["400", "500"], display: "swap" });

/** Site-wide defaults come from the database (Admin → Settings). Pages refine them. */
export async function generateMetadata(): Promise<Metadata> {
  const [settings, profile] = await Promise.all([getSettings(), getProfile()]);
  const name = profile?.name ?? "Aditya Kumar Singh";
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: settings.seo.siteTitle, template: `%s | ${name}` },
    description: settings.seo.siteDescription,
    applicationName: `${name} — Portfolio`,
    authors: [{ name, url: profile?.githubUrl ?? undefined }],
    creator: name,
    keywords: settings.seo.keywords,
    alternates: { canonical: "/" },
    openGraph: { type: "website", siteName: name, locale: "en_IN", title: settings.seo.siteTitle, description: settings.seo.siteDescription, url: "/" },
    twitter: { card: "summary", title: settings.seo.siteTitle, description: settings.seo.siteDescription },
  };
}

export const viewport: Viewport = { themeColor: "#090A0F", colorScheme: "dark" };

/** Enables entrance animations only when reduced motion isn't requested. Without JS, all content stays visible. */
const motionScript = `try{if(!matchMedia('(prefers-reduced-motion: reduce)').matches){document.documentElement.classList.add('motion-ok')}}catch(e){}`;

export default function RootLayout({ children }: Readonly<LayoutProps<"/">>) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${manrope.variable} ${ibmPlexMono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: motionScript }} />
      </head>
      <body className="min-h-screen bg-background font-sans text-foreground antialiased">{children}</body>
    </html>
  );
}
