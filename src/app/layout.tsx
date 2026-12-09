import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ขอเหมือนเดิม",
  description: "เกมร้านอาหารที่ลูกค้าสั่งด้วยเสียงภาษาถิ่น ฟังให้ออก ทำให้ถูก จนลูกค้าพูดว่าขอเหมือนเดิม",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#10201c" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link href="https://fonts.googleapis.com/css2?family=Mitr:wght@500;600&family=Anuphan:wght@400;600&display=swap" rel="stylesheet" />
      </head>
      <body>{children}</body>
    </html>
  );
}
