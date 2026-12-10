import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Comprice",
  description: "Base local do Comprice. A aplicação de produto ainda não está aqui.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
