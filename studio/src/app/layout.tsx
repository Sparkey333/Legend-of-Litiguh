import type { Metadata } from "next";
import { Fraunces, Figtree } from "next/font/google";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import "./globals.css";

const display = Fraunces({
  variable: "--font-display",
  subsets: ["latin"],
});

const body = Figtree({
  variable: "--font-body",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Legend of Litiguh",
    template: "%s · Legend of Litiguh",
  },
  description:
    "Official Legend of Litiguh studio for B. L. Barkey’s Creation Stones saga—Stone of Matter, Stone of Water, and the nine-book arc across Proelum.",
  openGraph: {
    title: "Legend of Litiguh",
    description:
      "Epic fantasy of Guardians, Creation Stones, and the war for Proelum by B. L. Barkey.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} h-full`}>
      <body className="min-h-full flex flex-col antialiased">
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
