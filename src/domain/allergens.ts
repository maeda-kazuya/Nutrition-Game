import { ALLERGENS, type Allergen, type Dish, type Food } from './types'

/** 料理に入っているアレルゲン（特定原材料8品目）。ALLERGENS の順にならべる */
export function dishAllergens(dish: Dish, foods: Food[]): Allergen[] {
  const byId = new Map(foods.map((f) => [f.id, f]))
  const found = new Set<Allergen>()
  for (const ing of dish.ingredients) {
    for (const a of byId.get(ing.foodId)?.allergens ?? []) found.add(a)
  }
  return ALLERGENS.filter((a) => found.has(a))
}

/** アレルゲンが入っている材料（どの食品にどのアレルゲンがあるか） */
export function allergenSources(dish: Dish, foods: Food[], allergen: Allergen): Food[] {
  const byId = new Map(foods.map((f) => [f.id, f]))
  return dish.ingredients
    .map((ing) => byId.get(ing.foodId))
    .filter((f): f is Food => f !== undefined && f.allergens.includes(allergen))
}

export type AllergenViolation = {
  dish: Dish
  allergens: Allergen[]
}

/** 献立の中で、お客さんのアレルゲンが入っている料理を返す。空なら問題なし */
export function findAllergenViolations(
  dishes: Dish[],
  customerAllergens: readonly Allergen[],
  foods: Food[],
): AllergenViolation[] {
  if (customerAllergens.length === 0) return []
  const result: AllergenViolation[] = []
  for (const dish of dishes) {
    const hit = dishAllergens(dish, foods).filter((a) => customerAllergens.includes(a))
    if (hit.length > 0) result.push({ dish, allergens: hit })
  }
  return result
}
