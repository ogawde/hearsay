import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Fraunces, Geist, Geist_Mono } from "next/font/google";
import { TreePine } from "lucide-react";
import { StringLights } from "@/components/holiday";
import "./globals.css";

const body = Geist({ variable: "--font-body", subsets: ["latin"] });
const mono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const display = Fraunces({ variable: "--font-display", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL ?? "https://hearsay-capby.sprites.app"),
  twitter: { card: "summary_large_image" },
  title: "Hearsay: settle the family stories this Christmas",
  description: "Everyone records their version of the same story. Hearsay plays back the moments where you disagree.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-US" className={`${body.variable} ${mono.variable} ${display.variable} antialiased`}>
      <body className="flex min-h-dvh flex-col">
        <header className="dark bg-background text-foreground">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-5 py-2">
            <Link href="/" className="flex items-center gap-2 py-2 font-display text-xl font-semibold">
              <TreePine className="size-6 text-brass" /> Hearsay
            </Link>
            <nav className="flex gap-4 whitespace-nowrap text-sm text-muted-foreground sm:gap-5">
              <Link href="/sample" className="py-3 hover:text-foreground">Sample<span className="hidden min-[360px]:inline"> story</span></Link>
              <Link href="/new" className="py-3 hover:text-foreground">New<span className="hidden min-[360px]:inline"> story</span></Link>
            </nav>
          </div>
          <StringLights />
        </header>
        <main className="flex-1">{children}</main>
        <footer className="dark mt-10 bg-background text-foreground">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-center gap-x-8 gap-y-4 px-5 py-7">
            <span className="text-sm text-muted-foreground">Powered by</span>
            <a href="https://fly.io" target="_blank" rel="noreferrer" aria-label="Fly.io" className="py-1 opacity-90 transition hover:opacity-100">
              <Image src="/logos/fly.svg" alt="Fly.io" width={105} height={34} unoptimized />
            </a>
            <a href="https://deepgram.com" target="_blank" rel="noreferrer" aria-label="Deepgram" className="py-3 opacity-90 transition hover:opacity-100">
              <Image src="/logos/deepgram.svg" alt="Deepgram" width={100} height={19} unoptimized />
            </a>
          </div>
        </footer>
      </body>
    </html>
  );
}
