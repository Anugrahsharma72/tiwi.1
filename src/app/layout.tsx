import type { Metadata } from "next";
import "./globals.css";
import Nav from "@/components/Nav";
export const metadata: Metadata = {
  title: "Tiwi — anonymous letters",
  description: "Anonymous to receiver. For IIIT-A students only.",
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-white font-sans text-neutral-900 antialiased">
        <Nav />
        <main className="mx-auto max-w-3xl px-5 py-10">{children}</main>
        <footer className="mx-auto max-w-3xl px-5 pb-10 text-xs leading-5 text-neutral-500">
          Anonymous to receiver. For IIIT-A students only.
        </footer>
      </body>
    </html>
  );
}
