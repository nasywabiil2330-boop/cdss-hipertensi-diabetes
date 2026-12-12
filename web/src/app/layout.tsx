import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CDSS PTM · SIMRS",
  description: "Rekam medis rawat jalan dengan peringatan dini risiko hipertensi dan diabetes",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id">
      <body className="antialiased">{children}</body>
    </html>
  );
}
