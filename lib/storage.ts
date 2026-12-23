"use client";

import { useSyncExternalStore } from "react";
import type { Activity, Profile, Sex } from "./calorie";
import { daysBetween, todayISO } from "./date";
import type { WeekPlan } from "./schema";

export interface StoredProfile {
  sex: Sex;
  age: number;
  heightCm: number;
  currentKg: number;
  targetKg: number;
  activity: Activity;
  startKg: number;
  startDate: string;
  targetDate: string;
}

export interface StoredPlan {
  plan: WeekPlan;
  targetCalories: number;
  request: string;
  createdAt: string;
}

export interface WeightEntry {
  date: string;
  kg: number;
}

export const KEYS = {
  profile: "diet.profile",
  plan: "diet.plan",
  weights: "diet.weights",
  checked: "diet.checked",
} as const;

const listeners = new Set<() => void>();
const cache = new Map<string, unknown>();

function notify() {
  for (const l of listeners) l();
}

if (typeof window !== "undefined") {
  // 다른 탭에서 바뀐 내용도 반영한다.
  window.addEventListener("storage", () => {
    cache.clear();
    notify();
  });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function readStored<T>(key: string): T | null {
  if (cache.has(key)) return cache.get(key) as T | null;
  let value: T | null = null;
  try {
    const raw = window.localStorage.getItem(key);
    value = raw ? (JSON.parse(raw) as T) : null;
  } catch {
    value = null;
  }
  cache.set(key, value);
  return value;
}

export function writeStored<T>(key: string, value: T | null) {
  cache.set(key, value);
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // 저장 공간이 막혀 있어도 이번 세션 동안은 메모리 값으로 동작한다.
  }
  notify();
}

export function clearAll() {
  for (const key of Object.values(KEYS)) writeStored(key, null);
}

/** 서버 렌더와 첫 하이드레이션에서는 undefined, 그 뒤로는 저장된 값 또는 null. */
export function useStored<T>(key: string): T | null | undefined {
  return useSyncExternalStore(
    subscribe,
    () => readStored<T>(key),
    () => undefined,
  );
}

/** 서버 렌더에서는 빈 문자열, 브라우저에서는 오늘 날짜. */
export function useToday(): string {
  return useSyncExternalStore(subscribe, todayISO, () => "");
}

/** 저장된 프로필을 오늘 기준 남은 기간으로 환산해 칼로리 계산 입력으로 바꾼다. */
export function toGoalInput(p: StoredProfile, today: string): Profile {
  const weeks = Math.max(1, Math.ceil(daysBetween(today, p.targetDate) / 7));
  return {
    sex: p.sex,
    age: p.age,
    heightCm: p.heightCm,
    currentKg: p.currentKg,
    targetKg: p.targetKg,
    activity: p.activity,
    weeks,
  };
}
