import type { Metadata } from "next";
import Nav from "@/components/Nav";
import "./globals.css";

export const metadata: Metadata = {
  title: "오늘 뭐 먹지 · 목표 체중 식단",
  description:
    "목표 체중에 맞는 한 주 식단을 만들고, 필요한 재료를 장보기 목록으로 정리합니다.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <Nav />
        <main className="mx-auto w-full max-w-2xl flex-1 px-4 pb-16 pt-6">
          {children}
        </main>
        <footer className="mx-auto w-full max-w-2xl px-4 pb-8 text-xs leading-relaxed text-stone-500">
          이 앱이 보여 주는 칼로리와 식단은 일반적인 계산식에 따른 참고용이며
          의학적 조언이 아닙니다. 질환이 있거나 임신·수유 중이라면 의료진과
          상의해 주세요.
        </footer>
      </body>
    </html>
  );
}
