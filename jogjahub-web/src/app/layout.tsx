import type { Metadata } from "next";
import { Inter, Lexend, Playfair_Display } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/src/hooks/useAuth";
import { PageTransition } from "@/src/components/motion/PageTransition";

const lexend = Lexend({ subsets: ["latin"], variable: "--font-lexend", display: "swap" });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const playfair = Playfair_Display({
  subsets: ["latin"],
  style: "italic",
  weight: "400",
  variable: "--landing-serif",
  display: "swap",
});

export const metadata: Metadata = {
  title: "JogjaHub",
  description: "Temukan layanan wisuda, penginapan, dan gifting lokal di Yogyakarta.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id" data-scroll-behavior="smooth">
      <body className={`${lexend.variable} ${inter.variable} ${playfair.variable} bg-[#FFF8F2] text-[#121C2A] antialiased`}>
        <AuthProvider>{children}</AuthProvider>
        <PageTransition />
      </body>
    </html>
  );
}
