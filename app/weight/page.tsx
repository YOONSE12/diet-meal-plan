"use client";

import { useState } from "react";
import { Loading, NeedGoal } from "@/components/NeedGoal";
import { formatKoreanDate } from "@/lib/date";
import {
  KEYS,
  useStored,
  useToday,
  writeStored,
  type StoredProfile,
  type WeightEntry,
} from "@/lib/storage";

export default function WeightPage() {
  const profile = useStored<StoredProfile>(KEYS.profile);
  const weights = useStored<WeightEntry[]>(KEYS.weights);
  const today = useToday();

  if (profile === undefined || weights === undefined || !today) return <Loading />;
  if (!profile) {
    return <NeedGoal what="체중을 기록하려면 먼저 목표 체중을 정해 주세요." />;
  }
  return <WeightView profile={profile} weights={weights ?? []} today={today} />;
}

function WeightView({
  profile,
  weights,
  today,
}: {
  profile: StoredProfile;
  weights: WeightEntry[];
  today: string;
}) {
  const [date, setDate] = useState(today);
  const [kg, setKg] = useState("");
  const [error, setError] = useState<string | null>(null);

  const sorted = [...weights].sort((a, b) => b.date.localeCompare(a.date));

  /** 기록을 저장하고, 가장 최근 체중을 현재 체중으로 반영한다. */
  function commit(next: WeightEntry[]) {
    writeStored(KEYS.weights, next);
    const latest = [...next].sort((a, b) => b.date.localeCompare(a.date))[0];
    if (latest && latest.kg !== profile.currentKg) {
      writeStored<StoredProfile>(KEYS.profile, { ...profile, currentKg: latest.kg });
    }
  }

  function add(e: React.FormEvent) {
    e.preventDefault();
    const value = Number(kg);
    if (!kg.trim() || !Number.isFinite(value) || value < 30 || value > 250) {
      setError("체중은 30kg에서 250kg 사이로 입력해 주세요.");
      return;
    }
    if (!date || date > today) {
      setError("오늘 또는 지난 날짜를 골라 주세요.");
      return;
    }
    setError(null);
    commit([...weights.filter((w) => w.date !== date), { date, kg: value }]);
    setKg("");
  }

  const total = profile.targetKg - profile.startKg;
  const moved = profile.currentKg - profile.startKg;
  const progress =
    total === 0 ? 1 : Math.min(1, Math.max(0, moved / total));
  const remaining = Math.abs(profile.targetKg - profile.currentKg);
  const reached = total === 0 || progress >= 1;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">체중 기록</h1>

      <div className="card">
        <div className="flex items-baseline justify-between">
          <p className="text-sm text-stone-600">현재</p>
          <p className="text-sm text-stone-600">목표 {profile.targetKg}kg</p>
        </div>
        <p className="text-4xl font-bold tabular-nums">
          {profile.currentKg}
          <span className="ml-1 text-lg font-semibold">kg</span>
        </p>
        <div
          role="progressbar"
          aria-label="목표까지 진행률"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress * 100)}
          className="mt-4 h-3 overflow-hidden rounded-full bg-stone-100"
        >
          <div
            className="h-full rounded-full bg-emerald-600 transition-[width]"
            style={{ width: `${progress * 100}%` }}
          />
        </div>
        <p className="mt-2 text-sm text-stone-700">
          {reached
            ? "목표 체중에 도달했습니다."
            : `시작 ${profile.startKg}kg에서 ${Math.abs(moved).toFixed(1)}kg 변화, 목표까지 ${remaining.toFixed(1)}kg 남았습니다.`}
        </p>
      </div>

      <form onSubmit={add} className="card space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="date" className="label">
              날짜
            </label>
            <input
              id="date"
              type="date"
              className="field"
              max={today}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>
          <div>
            <label htmlFor="kg" className="label">
              체중 (kg)
            </label>
            <input
              id="kg"
              type="number"
              inputMode="decimal"
              step="0.1"
              className="field"
              value={kg}
              onChange={(e) => setKg(e.target.value)}
              required
            />
          </div>
        </div>
        {error && (
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}
        <button type="submit" className="btn w-full">
          기록하기
        </button>
        <p className="text-xs leading-relaxed text-stone-500">
          가장 최근 기록이 현재 체중이 되고, 다음에 식단을 만들 때 하루 목표
          칼로리가 그에 맞춰 다시 계산됩니다.
        </p>
      </form>

      {sorted.length > 0 && (
        <section className="card p-0">
          <h2 className="border-b border-stone-100 px-5 py-3 text-sm font-bold text-stone-700">
            기록
          </h2>
          <ul className="divide-y divide-stone-100">
            {sorted.map((w, i) => {
              const prev = sorted[i + 1];
              const diff = prev ? w.kg - prev.kg : null;
              return (
                <li
                  key={w.date}
                  className="flex items-center justify-between gap-3 px-5 py-3"
                >
                  <span className="text-sm text-stone-700">
                    {formatKoreanDate(w.date)}
                  </span>
                  <span className="flex items-center gap-3">
                    {diff !== null && diff !== 0 && (
                      <span className="text-xs tabular-nums text-stone-500">
                        {diff > 0 ? "+" : "−"}
                        {Math.abs(diff).toFixed(1)}
                      </span>
                    )}
                    <span className="font-semibold tabular-nums">{w.kg}kg</span>
                    <button
                      type="button"
                      className="btn-ghost"
                      onClick={() =>
                        commit(weights.filter((x) => x.date !== w.date))
                      }
                      disabled={sorted.length === 1}
                      aria-label={`${formatKoreanDate(w.date)} 기록 삭제`}
                    >
                      삭제
                    </button>
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
