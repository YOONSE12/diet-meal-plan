import { describe, expect, it } from "vitest";
import { bmi, bmr, computeGoal, type Profile } from "./calorie";

const base: Profile = {
  sex: "male",
  age: 30,
  heightCm: 175,
  currentKg: 72,
  targetKg: 65,
  weeks: 10,
  activity: "moderate",
};

describe("bmr", () => {
  it("Mifflin-St Jeor 공식으로 남성 기초대사량을 계산한다", () => {
    expect(bmr(base)).toBeCloseTo(1668.75, 2);
  });

  it("여성은 상수가 -161이다", () => {
    expect(
      bmr({ ...base, sex: "female", heightCm: 160, currentKg: 55 }),
    ).toBeCloseTo(1239, 2);
  });
});

describe("bmi", () => {
  it("체중(kg) / 키(m)^2", () => {
    expect(bmi(50, 160)).toBeCloseTo(19.53, 2);
  });
});

describe("computeGoal", () => {
  it("감량 목표에 맞는 하루 칼로리를 계산한다", () => {
    const r = computeGoal(base);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    // TDEE 1668.75 * 1.55 = 2586.56, 주 0.7kg 감량 = 하루 770kcal 적자
    expect(Math.round(r.tdee)).toBe(2587);
    expect(r.weeklyChangeKg).toBeCloseTo(-0.7, 5);
    expect(r.targetCalories).toBe(1820);
    expect(r.weeksToGoal).toBe(10);
    expect(r.adjusted).toBe(false);
  });

  it("주당 1kg을 넘는 감량은 1kg으로 제한하고, 하한 아래로 내려가지 않는다", () => {
    const r = computeGoal({
      sex: "female",
      age: 30,
      heightCm: 160,
      currentKg: 55,
      targetKg: 50,
      weeks: 4,
      activity: "sedentary",
    });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.targetCalories).toBe(1200);
    expect(r.adjusted).toBe(true);
    // TDEE 1486.8 - 1200 = 286.8kcal 적자 → 주 0.26kg → 5kg에 20주
    expect(r.weeklyChangeKg).toBeCloseTo(-0.2607, 3);
    expect(r.weeksToGoal).toBe(20);
  });

  it("남성 하한은 1500kcal이다", () => {
    const r = computeGoal({ ...base, activity: "sedentary", weeks: 5 });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.targetCalories).toBe(1500);
    expect(r.adjusted).toBe(true);
  });

  it("목표 체중의 BMI가 18.5 미만이면 막는다", () => {
    const r = computeGoal({
      ...base,
      sex: "female",
      heightCm: 160,
      currentKg: 52,
      targetKg: 45,
    });
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.code).toBe("UNDERWEIGHT_TARGET");
  });

  it("만 19세 미만은 막는다", () => {
    const r = computeGoal({ ...base, age: 16 });
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.code).toBe("MINOR");
  });

  it("범위를 벗어난 입력은 막는다", () => {
    const r = computeGoal({ ...base, heightCm: 20 });
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.code).toBe("INVALID_INPUT");
  });

  it("목표와 현재 체중이 같으면 유지 칼로리를 준다", () => {
    const r = computeGoal({ ...base, targetKg: 72 });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.targetCalories).toBe(2590);
    expect(r.weeklyChangeKg).toBe(0);
    expect(r.weeksToGoal).toBe(0);
  });

  it("증량은 주당 0.5kg으로 제한한다", () => {
    const r = computeGoal({ ...base, currentKg: 60, targetKg: 70, weeks: 4 });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.weeklyChangeKg).toBeCloseTo(0.5, 5);
    expect(r.adjusted).toBe(true);
    expect(r.weeksToGoal).toBe(20);
  });
});
