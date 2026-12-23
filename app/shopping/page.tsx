"use client";

import Link from "next/link";
import { useState } from "react";
import { Loading } from "@/components/NeedGoal";
import { buildShoppingList, formatAmounts } from "@/lib/shopping";
import { KEYS, useStored, writeStored, type StoredPlan } from "@/lib/storage";

export default function ShoppingPage() {
  const stored = useStored<StoredPlan>(KEYS.plan);
  const checkedList = useStored<string[]>(KEYS.checked);
  const [copied, setCopied] = useState(false);

  if (stored === undefined || checkedList === undefined) return <Loading />;
  if (!stored) {
    return (
      <div className="card text-center">
        <p className="text-stone-700">
          식단을 먼저 만들면 필요한 재료가 여기에 정리됩니다.
        </p>
        <Link href="/plan" className="btn mt-4">
          식단 만들러 가기
        </Link>
      </div>
    );
  }

  const groups = buildShoppingList(stored.plan);
  const checked = new Set(checkedList ?? []);
  const all = groups.flatMap((g) => g.items);
  const done = all.filter((i) => checked.has(i.key)).length;

  function toggle(key: string) {
    const next = new Set(checked);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    writeStored<string[]>(KEYS.checked, [...next]);
  }

  async function copy() {
    const text = groups
      .map(
        (g) =>
          `[${g.category}]\n` +
          g.items
            .filter((i) => !checked.has(i.key))
            .map((i) => `- ${i.name} ${formatAmounts(i.amounts)}`)
            .join("\n"),
      )
      .join("\n\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">장보기 목록</h1>
          <p className="mt-1 text-sm text-stone-600" aria-live="polite">
            한 주 식단, 1인분 기준 · {all.length}가지 중{" "}
            <strong className="tabular-nums text-emerald-700">{done}</strong>가지
            담음
          </p>
        </div>
        <button type="button" className="btn-ghost shrink-0" onClick={copy}>
          {copied ? "복사했어요" : "남은 것 복사"}
        </button>
      </div>

      {groups.map((group) => (
        <section key={group.category} className="card p-0">
          <h2 className="border-b border-stone-100 px-5 py-3 text-sm font-bold text-stone-700">
            {group.category}
          </h2>
          <ul className="divide-y divide-stone-100">
            {group.items.map((item) => {
              const isChecked = checked.has(item.key);
              return (
                <li key={item.key}>
                  <label className="flex cursor-pointer items-start gap-3 px-5 py-3 hover:bg-stone-50">
                    <input
                      type="checkbox"
                      className="mt-1 size-4 shrink-0 accent-emerald-600"
                      checked={isChecked}
                      onChange={() => toggle(item.key)}
                    />
                    <span className="min-w-0 flex-1">
                      <span
                        className={`flex items-baseline justify-between gap-3 ${
                          isChecked ? "text-stone-400 line-through" : ""
                        }`}
                      >
                        <span className="font-medium">{item.name}</span>
                        <span className="shrink-0 text-sm tabular-nums">
                          {formatAmounts(item.amounts)}
                        </span>
                      </span>
                      <span className="mt-0.5 block truncate text-xs text-stone-500">
                        {item.usedIn.join(" · ")}
                      </span>
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
