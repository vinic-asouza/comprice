import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Comprice",
  description: "Acesso ao Comprice: entrar, criar conta ou recuperar a senha.",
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
