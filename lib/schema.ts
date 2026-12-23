import { z } from "zod";

export const CATEGORIES = [
  "채소·과일",
  "육류·해산물",
  "유제품·달걀",
  "곡물·면",
  "양념·소스",
  "기타",
] as const;

export const MEAL_TYPES = ["breakfast", "lunch", "dinner"] as const;
export type MealType = (typeof MEAL_TYPES)[number];

export const MEAL_LABELS: Record<MealType, string> = {
  breakfast: "아침",
  lunch: "점심",
  dinner: "저녁",
};

/** 하루 칼로리를 끼니별로 나누는 비율 */
export const MEAL_SHARE: Record<MealType, number> = {
  breakfast: 0.25,
  lunch: 0.4,
  dinner: 0.35,
};

export const DAY_LABELS = ["월", "화", "수", "목", "금", "토", "일"] as const;

export const ingredientSchema = z.object({
  name: z.string().describe("재료 이름. 예: 닭가슴살, 양파"),
  quantity: z.number().describe("1인분 기준 수량 (숫자만)"),
  unit: z.string().describe("단위. 예: g, ml, 개, 큰술, 모, 줌"),
  category: z.enum(CATEGORIES),
});

export const mealSchema = z.object({
  name: z.string().describe("메뉴 이름"),
  kcal: z.number().describe("1인분 칼로리(kcal)"),
  ingredients: z.array(ingredientSchema),
});

export const daySchema = z.object({
  breakfast: mealSchema,
  lunch: mealSchema,
  dinner: mealSchema,
});

export const weekPlanSchema = z.object({
  days: z.array(daySchema).describe("월요일부터 일요일까지 7일"),
});

export type Ingredient = z.infer<typeof ingredientSchema>;
export type Meal = z.infer<typeof mealSchema>;
export type DayPlan = z.infer<typeof daySchema>;
export type WeekPlan = z.infer<typeof weekPlanSchema>;
export type Category = (typeof CATEGORIES)[number];

export function dayTotal(day: DayPlan): number {
  return MEAL_TYPES.reduce((sum, t) => sum + day[t].kcal, 0);
}
