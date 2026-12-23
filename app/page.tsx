"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loading } from "@/components/NeedGoal";
import {
  ACTIVITY_LABELS,
  computeGoal,
  type Activity,
  type GoalResult,
  type Profile,
  type Sex,
} from "@/lib/calorie";
import { addDays, formatKoreanDate } from "@/lib/date";
import {
  KEYS,
  clearAll,
  readStored,
  toGoalInput,
  useStored,
  useToday,
  writeStored,
  type StoredProfile,
  type WeightEntry,
} from "@/lib/storage";

export default function GoalPage() {
  const profile = useStored<StoredProfile>(KEYS.profile);
  const today = useToday();
  if (profile === undefined || !today) return <Loading />;
  return (
    <GoalForm
      key={profile?.startDate ?? "new"}
      profile={profile}
      today={today}
    />
  );
}

interface Fields {
  sex: Sex;
  activity: Activity;
  age: string;
  heightCm: string;
  currentKg: string;
  targetKg: string;
  weeks: string;
}

function initialFields(profile: StoredProfile | null, today: string): Fields {
  if (!profile) {
    return {
      sex: "female",
      activity: "light",
      age: "",
      heightCm: "",
      currentKg: "",
      targetKg: "",
      weeks: "",
    };
  }
  const input = toGoalInput(profile, today);
  return {
    sex: input.sex,
    activity: input.activity,
    age: String(input.age),
    heightCm: String(input.heightCm),
    currentKg: String(input.currentKg),
    targetKg: String(input.targetKg),
    weeks: String(input.weeks),
  };
}

function parse(f: Fields): Profile | null {
  const nums = [f.age, f.heightCm, f.currentKg, f.targetKg, f.weeks];
  if (nums.some((n) => n.trim() === "" || !Number.isFinite(Number(n)))) {
    return null;
  }
  return {
    sex: f.sex,
    activity: f.activity,
    age: Number(f.age),
    heightCm: Number(f.heightCm),
    currentKg: Number(f.currentKg),
    targetKg: Number(f.targetKg),
    weeks: Number(f.weeks),
  };
}

function GoalForm({
  profile,
  today,
}: {
  profile: StoredProfile | null;
  today: string;
}) {
  const router = useRouter();
  const [fields, setFields] = useState(() => initialFields(profile, today));
  const [confirmReset, setConfirmReset] = useState(false);

  const input = parse(fields);
  const result = input ? computeGoal(input) : null;

  const set = <K extends keyof Fields>(key: K, value: Fields[K]) =>
    setFields((f) => ({ ...f, [key]: value }));

  function save(e: React.FormEvent) {
    e.preventDefault();
    if (!input || !result?.ok) return;
    const stored: StoredProfile = {
      sex: input.sex,
      age: input.age,
      heightCm: input.heightCm,
      currentKg: input.currentKg,
      targetKg: input.targetKg,
      activity: input.activity,
      startKg: profile?.startKg ?? input.currentKg,
      startDate: profile?.startDate ?? today,
      targetDate: addDays(today, Math.round(input.weeks * 7)),
    };
    writeStored(KEYS.profile, stored);

    const weights = readStored<WeightEntry[]>(KEYS.weights) ?? [];
    writeStored(KEYS.weights, [
      ...weights.filter((w) => w.date !== today),
      { date: today, kg: input.currentKg },
    ]);
    router.push("/plan");
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">목표 체중을 알려 주세요</h1>
        <p className="mt-2 text-sm leading-relaxed text-stone-600">
          목표에 맞는 하루 칼로리를 계산하고, 그에 맞춰 한 주 식단과 장보기
          목록을 만들어 드립니다.
        </p>
      </div>

      <form onSubmit={save} className="space-y-6">
        <div className="card space-y-5">
          <fieldset>
            <legend className="label">성별</legend>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  ["female", "여성"],
                  ["male", "남성"],
                ] as const
              ).map(([value, label]) => (
                <label
                  key={value}
                  className={`cursor-pointer rounded-xl border px-3 py-2.5 text-center text-sm font-medium transition has-focus-visible:outline-2 has-focus-visible:outline-emerald-600 ${
                    fields.sex === value
                      ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                      : "border-stone-300 text-stone-600 hover:bg-stone-50"
                  }`}
                >
                  <input
                    type="radio"
                    name="sex"
                    value={value}
                    checked={fields.sex === value}
                    onChange={() => set("sex", value)}
                    className="sr-only"
                  />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>

          <div className="grid grid-cols-2 gap-4">
            <NumberField
              id="age"
              label="나이 (만)"
              unit="세"
              value={fields.age}
              onChange={(v) => set("age", v)}
            />
            <NumberField
              id="height"
              label="키"
              unit="cm"
              value={fields.heightCm}
              onChange={(v) => set("heightCm", v)}
            />
            <NumberField
              id="current"
              label="현재 체중"
              unit="kg"
              step="0.1"
              value={fields.currentKg}
              onChange={(v) => set("currentKg", v)}
            />
            <NumberField
              id="target"
              label="목표 체중"
              unit="kg"
              step="0.1"
              value={fields.targetKg}
              onChange={(v) => set("targetKg", v)}
            />
          </div>

          <NumberField
            id="weeks"
            label="목표까지 기간"
            unit="주"
            value={fields.weeks}
            onChange={(v) => set("weeks", v)}
          />

          <div>
            <label htmlFor="activity" className="label">
              평소 활동량
            </label>
            <select
              id="activity"
              className="field"
              value={fields.activity}
              onChange={(e) => set("activity", e.target.value as Activity)}
            >
              {Object.entries(ACTIVITY_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {input && result && (
          <GoalSummary input={input} result={result} today={today} />
        )}

        <button type="submit" className="btn w-full" disabled={!result?.ok}>
          {profile ? "목표 저장하고 식단 보기" : "이 목표로 식단 만들기"}
        </button>
      </form>

      {profile && (
        <div className="text-center">
          {confirmReset ? (
            <span className="inline-flex items-center gap-2 text-sm text-stone-600">
              목표, 식단, 체중 기록이 모두 지워집니다.
              <button
                type="button"
                className="btn-ghost border-red-200 text-red-700"
                onClick={() => {
                  clearAll();
                  setConfirmReset(false);
                }}
              >
                지우기
              </button>
              <button
                type="button"
                className="btn-ghost"
                onClick={() => setConfirmReset(false)}
              >
                취소
              </button>
            </span>
          ) : (
            <button
              type="button"
              className="text-xs text-stone-500 underline underline-offset-2 hover:text-stone-700"
              onClick={() => setConfirmReset(true)}
            >
              처음부터 다시 시작
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function NumberField({
  id,
  label,
  unit,
  value,
  step = "1",
  onChange,
}: {
  id: string;
  label: string;
  unit: string;
  value: string;
  step?: string;
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <label htmlFor={id} className="label">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type="number"
          inputMode="decimal"
          step={step}
          min="0"
          required
          className="field pr-10"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-stone-500">
          {unit}
        </span>
      </div>
    </div>
  );
}

function GoalSummary({
  input,
  result,
  today,
}: {
  input: Profile;
  result: GoalResult;
  today: string;
}) {
  if (!result.ok) {
    return (
      <div
        role="alert"
        className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm leading-relaxed text-amber-900"
      >
        {result.message}
      </div>
    );
  }

  const weekly = Math.abs(result.weeklyChangeKg);
  const direction =
    result.weeklyChangeKg < 0 ? "감량" : result.weeklyChangeKg > 0 ? "증량" : null;
  const reachable = Number.isFinite(result.weeksToGoal);

  return (
    <div className="card border-emerald-200 bg-emerald-50/60" aria-live="polite">
      <p className="text-sm font-medium text-emerald-800">하루 목표 칼로리</p>
      <p className="mt-1 text-4xl font-bold tabular-nums text-emerald-900">
        {result.targetCalories.toLocaleString()}
        <span className="ml-1 text-lg font-semibold">kcal</span>
      </p>
      <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
        <div>
          <dt className="text-stone-500">유지 칼로리</dt>
          <dd className="font-semibold tabular-nums">
            {Math.round(result.tdee).toLocaleString()}kcal
          </dd>
        </div>
        <div>
          <dt className="text-stone-500">예상 속도</dt>
          <dd className="font-semibold tabular-nums">
            {direction ? `주 ${weekly.toFixed(2)}kg ${direction}` : "현재 체중 유지"}
          </dd>
        </div>
        {direction && reachable && (
          <div className="col-span-2">
            <dt className="text-stone-500">예상 도달 시점</dt>
            <dd className="font-semibold">
              약 {result.weeksToGoal}주 뒤 (
              {formatKoreanDate(addDays(today, result.weeksToGoal * 7))})
            </dd>
          </div>
        )}
      </dl>
      {result.adjusted && reachable && (
        <p className="mt-4 rounded-xl bg-white/80 p-3 text-sm leading-relaxed text-stone-700">
          입력하신 {input.weeks}주 안에 맞추려면 몸에 무리가 가는 속도라, 안전한
          범위로 늦췄습니다. 이 속도로는 약 {result.weeksToGoal}주가 걸립니다.
        </p>
      )}
      {!reachable && (
        <p className="mt-4 rounded-xl bg-white/80 p-3 text-sm leading-relaxed text-stone-700">
          지금 활동량에서는 유지 칼로리가 이미 낮아, 식단만으로 더 줄이는 것은
          권하지 않습니다. 활동량을 조금 늘리는 쪽을 함께 고려해 주세요.
        </p>
      )}
    </div>
  );
}
