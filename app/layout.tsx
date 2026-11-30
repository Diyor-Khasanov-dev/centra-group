import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Centra Group",
  description: "Centra Group director portal.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
