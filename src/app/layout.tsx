import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CVhjelp.no – Lag en CV som viser hva du kan",
  description:
    "Få hjelp til å lage en ny CV eller forbedre den du allerede har. Kom i gang uten å opprette konto.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="nb">
      <body>{children}</body>
    </html>
  );
}
