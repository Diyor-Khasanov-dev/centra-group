import "@fontsource-variable/manrope";
import "@fontsource-variable/playfair-display";
import type { Metadata } from "next";
import { getLocale } from "@/lib/locale";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Dargoh Residence", template: "%s | Dargoh Residence" },
  icons: { icon: "/brand/dargoh-mark.svg" },
  robots: { index: false, follow: false },
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang={await getLocale()}>
      <body>{children}</body>
    </html>
  );
}
