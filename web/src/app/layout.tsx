import type { Metadata } from "next";
import { Geist, Noto_Sans_KR } from "next/font/google";
import "./globals.css";
import { Header } from "@/components/Header";

export const dynamic = "force-dynamic";

const noto = Noto_Sans_KR({ weight: ["400", "500", "700"], variable: "--font-noto", preload: false, display: "swap" });
const geist = Geist({ weight: ["700"], subsets: ["latin"], variable: "--font-geist" });

export const metadata: Metadata = {
  title: "AKORA 아코라 — 세상의 변화를 읽는 광장",
  description: "의견은 자유롭게, 발언은 책임 있게. 국민 참여형 법률·입법 SNS",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={`${noto.variable} ${geist.variable} h-full antialiased`}>
      <body className="min-h-full">
        <Header />
        <main className="mx-auto max-w-[1200px] px-5 pt-[24px] pb-[36px] xl:px-0">{children}</main>
      </body>
    </html>
  );
}
