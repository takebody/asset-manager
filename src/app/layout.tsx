import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Asset Manager",
  description: "월별 자산·배당 기록",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko">
      <body className="antialiased">{children}</body>
    </html>
  );
}
