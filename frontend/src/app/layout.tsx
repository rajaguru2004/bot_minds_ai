/**
 * Shared page frame: fonts and the top bar with the two role links.
 * Atkinson Hyperlegible was designed so look-alike characters (0/O, 1/l)
 * never get confused, which matters when every figure is money.
 */
import type { Metadata } from "next";
import Link from "next/link";
import { Atkinson_Hyperlegible_Mono, Atkinson_Hyperlegible_Next } from "next/font/google";
import { ReceiptText } from "lucide-react";
import "./globals.css";

const ui = Atkinson_Hyperlegible_Next({ variable: "--font-ui", subsets: ["latin", "latin-ext"] });
const figures = Atkinson_Hyperlegible_Mono({ variable: "--font-figures", subsets: ["latin", "latin-ext"] });

export const metadata: Metadata = {
  title: "Income Qualification Calculator",
  description: "Qualifying monthly income, DTI and risk flags with every figure's working shown.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-IN" className={`${ui.variable} ${figures.variable} antialiased`}>
      <body className="min-h-screen">
        <header className="no-print border-b border-rule">
          <nav className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
            <Link href="/" className="flex items-center gap-2 whitespace-nowrap font-semibold">
              <ReceiptText aria-hidden className="size-5" />
              Income Qualification
            </Link>
            <div className="flex items-center gap-1 text-sm">
              <Link href="/apply" className="rounded-md px-3 py-2 hover:bg-desk-raised">
                Apply
              </Link>
              <Link href="/underwriter" className="rounded-md px-3 py-2 hover:bg-desk-raised">
                Underwriter
              </Link>
            </div>
          </nav>
        </header>
        {children}
      </body>
    </html>
  );
}
