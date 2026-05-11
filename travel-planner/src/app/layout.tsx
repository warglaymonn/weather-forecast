import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "旅行プラン天気チェッカー",
  description: "旅行プランを入力して、その日の天気で楽しめるか判定します",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  );
}
