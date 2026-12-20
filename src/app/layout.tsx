import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "本の図解サービス（検証版）",
  description: "1冊の本から、世界が広がる。招待制の検証版。",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  );
}
