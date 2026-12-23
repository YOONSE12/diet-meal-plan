"use client";

import Link from "next/link";
import { useState } from "react";
import { Loading, NeedGoal } from "@/components/NeedGoal";
import { computeGoal } from "@/lib/calorie";
import {
  DAY_LABELS,
  MEAL_LABELS,
  MEAL_TYPES,
  dayTotal,
  type Meal,
  type MealType,
  type WeekPlan,
} from "@/lib/schema";
import {
  KEYS,
  toGoalInput,
  useStored,
  useToday,
  writeStored,
  type StoredPlan,
  type StoredProfile,
} from "@/lib/storage";

async function callApi<T>(body: unknown): Promise<T> {
  const res = await fetch("/api/plan", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(
      data?.message ?? "식단을 만들지 못했습니다. 잠시 뒤 다시 시도해 주세요.",
    );
  }
  return data as T;
}

export default function PlanPage() {
  const profile = useStored<StoredProfile>(KEYS.profile);
  const stored = useStored<StoredPlan>(KEYS.plan);
  const today = useToday();

  if (profile === undefined || stored === undefined || !today) return <Loading />;
  if (!profile) {
    return <NeedGoal what="식단을 만들려면 먼저 목표 체중을 정해 주세요." />;
  }

  const goal = computeGoal(toGoalInput(profile, today));
  if (!goal.ok) {
    return <NeedGoal what={goal.message} />;
  }

  return (
    <PlanView
      targetCalories={goal.targetCalories}
      stored={stored}
      today={today}
    />
  );
}

function PlanView({
  targetCalories,
  stored,
  today,
}: {
  targetCalories: number;
  stored: StoredPlan | null;
  today: string;
}) {
  const [request, setRequest] = useState(stored?.request ?? "");
  const [busy, setBusy] = useState<"week" | `${number}-${MealType}` | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function generateWeek() {
    setBusy("week");
    setError(null);
    try {
      const { plan } = await callApi<{ plan: WeekPlan }>({
        mode: "week",
        targetCalories,
        request,
      });
      writeStored<StoredPlan>(KEYS.plan, {
        plan,
        targetCalories,
        request,
        createdAt: today,
      });
      writeStored<string[]>(KEYS.checked, []);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(null);
    }
  }

  async function swapMeal(dayIndex: number, mealType: MealType) {
    if (!stored) return;
    setBusy(`${dayIndex}-${mealType}`);
    setError(null);
    try {
      const avoid = stored.plan.days
        .flatMap((d) => MEAL_TYPES.map((t) => d[t].name))
        .slice(0, 30);
      const { meal } = await callApi<{ meal: Meal }>({
        mode: "meal",
        targetCalories: stored.targetCalories,
        mealType,
        avoid,
        request,
      });
      const days = stored.plan.days.map((d, i) =>
        i === dayIndex ? { ...d, [mealType]: meal } : d,
      );
      writeStored<StoredPlan>(KEYS.plan, { ...stored, plan: { days } });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(null);
    }
  }

  const outdated = stored && stored.targetCalories !== targetCalories;

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">이번 주 식단</h1>
          <p className="mt-1 text-sm text-stone-600">
            하루 목표{" "}
            <strong className="tabular-nums text-emerald-700">
              {targetCalories.toLocaleString()}kcal
            </strong>
          </p>
        </div>
        {stored && (
          <Link href="/shopping" className="btn shrink-0">
            장보기 목록
          </Link>
        )}
      </div>

      <div className="card space-y-3">
        <div>
          <label htmlFor="request" className="label">
            원하는 점이 있나요? (선택)
          </label>
          <input
            id="request"
            className="field"
            maxLength={200}
            placeholder="예: 매운 것 빼고, 자취생 예산, 해산물 알레르기"
            value={request}
            onChange={(e) => setRequest(e.target.value)}
            disabled={busy !== null}
          />
        </div>
        <button
          type="button"
          className="btn w-full"
          onClick={generateWeek}
          disabled={busy !== null}
        >
          {busy === "week"
            ? "식단을 만드는 중… (10~30초쯤 걸려요)"
            : stored
              ? "한 주 식단 다시 만들기"
              : "한 주 식단 만들기"}
        </button>
        {stored && busy !== "week" && (
          <p className="text-xs text-stone-500">
            다시 만들면 지금 식단과 장보기 체크 표시가 새것으로 바뀝니다.
          </p>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm leading-relaxed text-red-800"
        >
          {error}
        </div>
      )}

      {outdated && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm leading-relaxed text-amber-900">
          체중이나 목표가 바뀌어 하루 목표가{" "}
          {stored.targetCalories.toLocaleString()}kcal에서{" "}
          {targetCalories.toLocaleString()}kcal로 달라졌습니다. 아래 식단은 이전
          목표 기준이니, 다시 만들면 새 목표에 맞춰집니다.
        </div>
      )}

      {stored && (
        <ol className="space-y-4" aria-busy={busy === "week"}>
          {stored.plan.days.map((day, dayIndex) => (
            <li key={dayIndex} className="card p-0">
              <div className="flex items-center justify-between border-b border-stone-100 px-5 py-3">
                <h2 className="font-bold">{DAY_LABELS[dayIndex]}요일</h2>
                <span className="text-sm tabular-nums text-stone-600">
                  합계 {Math.round(dayTotal(day)).toLocaleString()}kcal
                </span>
              </div>
              <ul className="divide-y divide-stone-100">
                {MEAL_TYPES.map((type) => {
                  const meal = day[type];
                  const swapping = busy === `${dayIndex}-${type}`;
                  return (
                    <li key={type} className="px-5 py-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-emerald-700">
                            {MEAL_LABELS[type]}
                          </p>
                          <p className="font-medium">
                            {swapping ? "다른 메뉴를 찾는 중…" : meal.name}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <span className="text-sm tabular-nums text-stone-600">
                            {Math.round(meal.kcal)}kcal
                          </span>
                          <button
                            type="button"
                            className="btn-ghost"
                            onClick={() => swapMeal(dayIndex, type)}
                            disabled={busy !== null}
                            aria-label={`${DAY_LABELS[dayIndex]}요일 ${MEAL_LABELS[type]} ${meal.name} 다른 메뉴로 바꾸기`}
                          >
                            다른 메뉴로
                          </button>
                        </div>
                      </div>
                      {!swapping && meal.ingredients.length > 0 && (
                        <details className="mt-1.5">
                          <summary className="cursor-pointer text-xs text-stone-500 hover:text-stone-700">
                            재료 {meal.ingredients.length}가지
                          </summary>
                          <p className="mt-1 text-sm leading-relaxed text-stone-600">
                            {meal.ingredients
                              .map((i) => `${i.name} ${i.quantity}${i.unit}`)
                              .join(", ")}
                          </p>
                        </details>
                      )}
                    </li>
                  );
                })}
              </ul>
            </li>
          ))}
        </ol>
      )}

      {!stored && busy !== "week" && !error && (
        <p className="text-center text-sm text-stone-500">
          아직 식단이 없습니다. 위 버튼을 누르면 월요일부터 일요일까지 식단을
          만들어 드립니다.
        </p>
      )}
    </div>
  );
}
