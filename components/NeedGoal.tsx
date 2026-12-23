import Link from "next/link";

export function Loading() {
  return <p className="py-10 text-center text-sm text-stone-500">불러오는 중…</p>;
}

export function NeedGoal({ what }: { what: string }) {
  return (
    <div className="card text-center">
      <p className="text-stone-700">{what}</p>
      <Link href="/" className="btn mt-4">
        목표 정하러 가기
      </Link>
    </div>
  );
}
