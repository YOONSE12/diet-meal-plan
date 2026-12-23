import { describe, expect, it } from "vitest";
import { buildShoppingList, formatAmounts } from "./shopping";
import type { Meal, WeekPlan } from "./schema";

const meal = (name: string, ingredients: Meal["ingredients"]): Meal => ({
  name,
  kcal: 400,
  ingredients,
});

const empty = meal("빈 끼니", []);

const plan: WeekPlan = {
  days: [
    {
      breakfast: meal("계란말이", [
        { name: "달걀", quantity: 2, unit: "개", category: "유제품·달걀" },
        { name: "양파", quantity: 0.5, unit: "개", category: "채소·과일" },
      ]),
      lunch: meal("카레라이스", [
        { name: "양파", quantity: 1, unit: "개", category: "채소·과일" },
        { name: "닭가슴살", quantity: 150, unit: "g", category: "육류·해산물" },
      ]),
      dinner: meal("닭가슴살 샐러드", [
        { name: "닭 가슴살", quantity: 100, unit: "g", category: "육류·해산물" },
        { name: "양파", quantity: 50, unit: "g", category: "채소·과일" },
      ]),
    },
    {
      breakfast: meal("삶은 달걀", [
        { name: "달걀", quantity: 1, unit: "개", category: "유제품·달걀" },
      ]),
      lunch: empty,
      dinner: empty,
    },
  ],
};

describe("buildShoppingList", () => {
  const list = buildShoppingList(plan);
  const find = (name: string) =>
    list.flatMap((g) => g.items).find((i) => i.name === name);

  it("같은 재료, 같은 단위는 수량을 합친다", () => {
    expect(find("달걀")?.amounts).toEqual([{ quantity: 3, unit: "개" }]);
  });

  it("띄어쓰기만 다른 이름은 같은 재료로 본다", () => {
    expect(find("닭가슴살")?.amounts).toEqual([{ quantity: 250, unit: "g" }]);
  });

  it("단위가 다르면 따로 적는다", () => {
    expect(find("양파")?.amounts).toEqual([
      { quantity: 1.5, unit: "개" },
      { quantity: 50, unit: "g" },
    ]);
  });

  it("어느 메뉴에 쓰이는지 중복 없이 기록한다", () => {
    expect(find("양파")?.usedIn).toEqual([
      "계란말이",
      "카레라이스",
      "닭가슴살 샐러드",
    ]);
  });

  it("분류별로 묶고 정해진 순서로 정렬한다", () => {
    expect(list.map((g) => g.category)).toEqual([
      "채소·과일",
      "육류·해산물",
      "유제품·달걀",
    ]);
  });

  it("부동소수 오차 없이 합산한다", () => {
    const p: WeekPlan = {
      days: [
        {
          breakfast: meal("a", [
            { name: "간장", quantity: 0.1, unit: "큰술", category: "양념·소스" },
          ]),
          lunch: meal("b", [
            { name: "간장", quantity: 0.2, unit: "큰술", category: "양념·소스" },
          ]),
          dinner: empty,
        },
      ],
    };
    expect(buildShoppingList(p)[0].items[0].amounts[0].quantity).toBe(0.3);
  });
});

describe("formatAmounts", () => {
  it("수량과 단위를 이어 붙인다", () => {
    expect(
      formatAmounts([
        { quantity: 1.5, unit: "개" },
        { quantity: 50, unit: "g" },
      ]),
    ).toBe("1.5개 + 50g");
  });
});
