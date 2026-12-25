import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "OYLAB · Циклограмма",
  description: "Планирование работы школы",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru">
      <body className="antialiased">{children}</body>
    </html>
  );
}
