import { CATEGORIES, MEAL_TYPES, type Category, type WeekPlan } from "./schema";

export interface Amount {
  quantity: number;
  unit: string;
}

export interface ShoppingItem {
  /** 체크 상태를 저장할 때 쓰는 키 (띄어쓰기를 뺀 이름) */
  key: string;
  name: string;
  amounts: Amount[];
  usedIn: string[];
}

export interface ShoppingGroup {
  category: Category;
  items: ShoppingItem[];
}

const normalize = (name: string) => name.replace(/\s+/g, "");
const round = (n: number) => Math.round(n * 100) / 100;

/** 한 주 식단의 재료를 품목별로 합쳐 분류별 목록으로 만든다. */
export function buildShoppingList(plan: WeekPlan): ShoppingGroup[] {
  const items = new Map<string, ShoppingItem & { category: Category }>();

  for (const day of plan.days) {
    for (const type of MEAL_TYPES) {
      const meal = day[type];
      for (const ing of meal.ingredients) {
        const key = normalize(ing.name);
        if (!key) continue;
        let item = items.get(key);
        if (!item) {
          item = {
            key,
            name: ing.name.trim(),
            amounts: [],
            usedIn: [],
            category: ing.category,
          };
          items.set(key, item);
        }
        const unit = ing.unit.trim();
        const amount = item.amounts.find((a) => a.unit === unit);
        if (amount) amount.quantity = round(amount.quantity + ing.quantity);
        else item.amounts.push({ quantity: round(ing.quantity), unit });
        if (!item.usedIn.includes(meal.name)) item.usedIn.push(meal.name);
      }
    }
  }

  return CATEGORIES.map((category) => ({
    category,
    items: [...items.values()]
      .filter((i) => i.category === category)
      .map(({ key, name, amounts, usedIn }) => ({ key, name, amounts, usedIn })),
  })).filter((g) => g.items.length > 0);
}

export function formatAmounts(amounts: Amount[]): string {
  return amounts.map((a) => `${a.quantity}${a.unit}`).join(" + ");
}
