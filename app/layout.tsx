import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Masthead } from "@/components/Masthead";
import { SubNav } from "@/components/SubNav";
import { Footer } from "@/components/Footer";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "NepalVoice — Nepali text-to-speech for developers",
  description:
    "Natural Nepali text-to-speech with neural voices, a REST API, and real-time audio visualizers. No registration, no quotas — just convert.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={inter.variable}>
      <body>
        <Masthead />
        <SubNav />
        <main>{children}</main>
        <Footer />
      </body>
    </html>
  );
}
