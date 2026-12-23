export type Sex = "male" | "female";
export type Activity = "sedentary" | "light" | "moderate" | "active";

export interface Profile {
  sex: Sex;
  age: number;
  heightCm: number;
  currentKg: number;
  targetKg: number;
  /** 목표까지 잡은 기간(주) */
  weeks: number;
  activity: Activity;
}

export const ACTIVITY_FACTOR: Record<Activity, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
};

export const ACTIVITY_LABELS: Record<Activity, string> = {
  sedentary: "거의 앉아서 생활",
  light: "가벼운 활동 (주 1~3회 운동)",
  moderate: "보통 활동 (주 3~5회 운동)",
  active: "활동적 (주 6~7회 운동)",
};

/** 체지방 1kg에 해당하는 열량 */
const KCAL_PER_KG = 7700;
const MAX_WEEKLY_LOSS_KG = 1;
const MAX_WEEKLY_GAIN_KG = 0.5;
const MIN_HEALTHY_BMI = 18.5;
const MIN_AGE = 19;
export const CALORIE_FLOOR: Record<Sex, number> = { female: 1200, male: 1500 };

export type GoalErrorCode = "INVALID_INPUT" | "MINOR" | "UNDERWEIGHT_TARGET";

export type GoalResult =
  | {
      ok: true;
      bmr: number;
      tdee: number;
      /** 하루 목표 섭취 칼로리 (10kcal 단위) */
      targetCalories: number;
      /** 주당 체중 변화. 감량이면 음수 */
      weeklyChangeKg: number;
      /** 이 속도로 목표에 닿는 데 걸리는 주 수 */
      weeksToGoal: number;
      /** 안전 한계 때문에 요청한 속도보다 늦춰졌는지 */
      adjusted: boolean;
    }
  | { ok: false; code: GoalErrorCode; message: string };

/** Mifflin-St Jeor 기초대사량 */
export function bmr(p: Pick<Profile, "sex" | "age" | "heightCm" | "currentKg">) {
  const base = 10 * p.currentKg + 6.25 * p.heightCm - 5 * p.age;
  return p.sex === "male" ? base + 5 : base - 161;
}

export function bmi(kg: number, heightCm: number) {
  const m = heightCm / 100;
  return kg / (m * m);
}

/** 키에서 BMI 18.5에 해당하는 최소 체중 */
export function minHealthyKg(heightCm: number) {
  const m = heightCm / 100;
  return Math.ceil(MIN_HEALTHY_BMI * m * m * 10) / 10;
}

const inRange = (n: number, min: number, max: number) =>
  Number.isFinite(n) && n >= min && n <= max;

const roundTo10 = (n: number) => Math.round(n / 10) * 10;
/** 부동소수 오차로 10.0000001주가 11주가 되지 않게 한다 */
const ceilWeeks = (n: number) => Math.ceil(n - 1e-9);

export function computeGoal(p: Profile): GoalResult {
  if (
    !inRange(p.age, 1, 100) ||
    !inRange(p.heightCm, 120, 230) ||
    !inRange(p.currentKg, 30, 250) ||
    !inRange(p.targetKg, 30, 250) ||
    !inRange(p.weeks, 1, 104)
  ) {
    return {
      ok: false,
      code: "INVALID_INPUT",
      message: "입력한 값을 다시 확인해 주세요.",
    };
  }
  if (p.age < MIN_AGE) {
    return {
      ok: false,
      code: "MINOR",
      message:
        "만 19세 미만은 성장기라 이 앱에서 체중 조절 식단을 만들지 않습니다. 보호자나 의료진과 상의해 주세요.",
    };
  }
  if (bmi(p.targetKg, p.heightCm) < MIN_HEALTHY_BMI) {
    return {
      ok: false,
      code: "UNDERWEIGHT_TARGET",
      message: `목표 체중이 저체중 범위(BMI 18.5 미만)입니다. 키 ${p.heightCm}cm 기준으로 ${minHealthyKg(p.heightCm)}kg 이상으로 정해 주세요.`,
    };
  }

  const base = bmr(p);
  const tdee = base * ACTIVITY_FACTOR[p.activity];
  const diffKg = p.targetKg - p.currentKg;

  if (diffKg === 0) {
    return {
      ok: true,
      bmr: base,
      tdee,
      targetCalories: roundTo10(tdee),
      weeklyChangeKg: 0,
      weeksToGoal: 0,
      adjusted: false,
    };
  }

  if (diffKg > 0) {
    const requested = diffKg / p.weeks;
    const weekly = Math.min(requested, MAX_WEEKLY_GAIN_KG);
    return {
      ok: true,
      bmr: base,
      tdee,
      targetCalories: roundTo10(tdee + (weekly * KCAL_PER_KG) / 7),
      weeklyChangeKg: weekly,
      weeksToGoal: ceilWeeks(diffKg / weekly),
      adjusted: weekly < requested,
    };
  }

  const lossKg = -diffKg;
  const requested = lossKg / p.weeks;
  let weekly = Math.min(requested, MAX_WEEKLY_LOSS_KG);
  let calories = tdee - (weekly * KCAL_PER_KG) / 7;

  // 하한 아래로는 내리지 않는다. 유지 칼로리가 이미 하한보다 낮으면 유지 칼로리를 쓴다.
  const floor = Math.min(CALORIE_FLOOR[p.sex], tdee);
  if (calories < floor) {
    calories = floor;
    weekly = ((tdee - floor) * 7) / KCAL_PER_KG;
  }

  return {
    ok: true,
    bmr: base,
    tdee,
    targetCalories: roundTo10(calories),
    weeklyChangeKg: -weekly,
    weeksToGoal: weekly > 0 ? ceilWeeks(lossKg / weekly) : Infinity,
    adjusted: weekly < requested - 1e-9,
  };
}
