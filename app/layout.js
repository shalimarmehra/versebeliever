import { Lora, Newsreader, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { AppProviders, MainShell } from "@/components/shared/AppContext";
import Navbar from "@/components/navigation/Navbar";

const newsreader = Newsreader({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-newsreader",
  display: "swap",
});

const lora = Lora({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-lora",
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata = {
  title: "VerseBeliever — Serene Continuous Scripture Reading",
  description:
    "A peaceful, modern digital Bible reading journal for Scripture Moments, continuous chapter scrolling, quiet reflection, bookmarks, and notes.",
  manifest: "/manifest.webmanifest",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      data-theme="light"
      data-scroll-behavior="smooth"
      className={`${newsreader.variable} ${lora.variable} ${plusJakarta.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-screen antialiased">
        <AppProviders>
          <Navbar />
          <MainShell>{children}</MainShell>
        </AppProviders>
      </body>
    </html>
  );
}
