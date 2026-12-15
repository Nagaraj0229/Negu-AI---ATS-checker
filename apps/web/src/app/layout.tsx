import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Negu AI",
  description: "AI resume intelligence, running locally.",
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

