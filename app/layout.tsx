import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Openloop",
  description: "Clothing, textiles, and stories rooted in Indian craft.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
