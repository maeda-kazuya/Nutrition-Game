import {
  NUTRIENT_KEYS,
  type Dish,
  type DriEntry,
  type Food,
  type FoodGroup,
  type NutrientKey,
  type Nutrients,
} from './types'

/** 1食は1日の何分の1か */
export const MEALS_PER_DAY = 3

/** エネルギー比率からグラムに直すときの係数（kcal/g） */
const KCAL_PER_GRAM: Partial<Record<NutrientKey, number>> = {
  protein: 4,
  fat: 9,
  carbohydrate: 4,
}

export function emptyNutrients(): Nutrients {
  return Object.fromEntries(NUTRIENT_KEYS.map((k) => [k, 0])) as Nutrients
}

export function addNutrients(a: Nutrients, b: Nutrients): Nutrients {
  return Object.fromEntries(NUTRIENT_KEYS.map((k) => [k, a[k] + b[k]])) as Nutrients
}

/** 同じ foods 配列で何度も計算するので、食品の索引と料理ごとの結果を覚えておく */
const foodIndexCache = new WeakMap<Food[], Map<string, Food>>()
const dishNutrientCache = new WeakMap<Food[], WeakMap<Dish, Nutrients>>()

function foodIndex(foods: Food[]): Map<string, Food> {
  let byId = foodIndexCache.get(foods)
  if (!byId) {
    byId = new Map(foods.map((f) => [f.id, f]))
    foodIndexCache.set(foods, byId)
  }
  return byId
}

/** 料理1品の栄養値を、材料のグラム数から合計する */
export function sumDishNutrients(dish: Dish, foods: Food[]): Nutrients {
  let cache = dishNutrientCache.get(foods)
  const cached = cache?.get(dish)
  if (cached) return cached
  const byId = foodIndex(foods)
  let total = emptyNutrients()
  for (const ing of dish.ingredients) {
    const food = byId.get(ing.foodId)
    if (!food) throw new Error(`料理 "${dish.id}" の材料 "${ing.foodId}" が見つからない`)
    const ratio = ing.grams / 100
    const part = Object.fromEntries(NUTRIENT_KEYS.map((k) => [k, food.per100g[k] * ratio])) as Nutrients
    total = addNutrients(total, part)
  }
  if (!cache) {
    cache = new WeakMap()
    dishNutrientCache.set(foods, cache)
  }
  cache.set(dish, total)
  return total
}

/** 献立（料理の組み合わせ）の栄養値を合計する */
/** 料理の食品群（1〜6）。調味料など群のない食品は入れない */
export function dishFoodGroups(dish: Dish, foods: Food[]): FoodGroup[] {
  const byId = foodIndex(foods)
  const groups = new Set<FoodGroup>()
  for (const ing of dish.ingredients) {
    const g = byId.get(ing.foodId)?.foodGroup
    if (g) groups.add(g)
  }
  return [...groups].sort()
}

export function sumMenuNutrients(dishes: Dish[], foods: Food[]): Nutrients {
  return dishes.reduce((acc, d) => addNutrients(acc, sumDishNutrients(d, foods)), emptyNutrients())
}

/** 料理の値段（円）。priceOverride があればそれを使い、なければ材料から計算して整数に丸める */
export function dishPrice(dish: Dish, foods: Food[]): number {
  if (dish.priceOverride !== undefined) return dish.priceOverride
  const byId = foodIndex(foods)
  const raw = dish.ingredients.reduce(
    (sum, ing) => sum + (byId.get(ing.foodId)?.pricePer100g ?? 0) * (ing.grams / 100),
    0,
  )
  return Math.round(raw)
}

/** 1食分の目標。min だけ、max だけ、または両方を持つ */
export type MealTarget = { min?: number; max?: number }

/**
 * 摂取基準の1日の値を、1食分（1/3）の目標に直す。
 * energyRatio（%エネルギー）は、1食分のエネルギーの目標をもとにグラムに直す。
 */
export function resolveMealTargets(dri: DriEntry): Partial<Record<NutrientKey, MealTarget>> {
  const energyTarget = dri.daily.energy
  if (!energyTarget || energyTarget.kind !== 'energy') {
    throw new Error(`摂取基準 "${dri.id}" にエネルギーの目標がない`)
  }
  const mealEnergy = energyTarget.value / MEALS_PER_DAY
  const result: Partial<Record<NutrientKey, MealTarget>> = {}

  for (const key of NUTRIENT_KEYS) {
    const t = dri.daily[key]
    if (!t) continue
    switch (t.kind) {
      case 'energy':
        result[key] = { min: mealEnergy, max: mealEnergy }
        break
      case 'atLeast':
        result[key] = { min: t.value / MEALS_PER_DAY }
        break
      case 'atMost':
        result[key] = { max: t.value / MEALS_PER_DAY }
        break
      case 'energyRatio': {
        const kcalPerGram = KCAL_PER_GRAM[key]
        if (!kcalPerGram) throw new Error(`"${key}" はエネルギー比率で目標を決められない`)
        result[key] = {
          min: (mealEnergy * t.minPct) / 100 / kcalPerGram,
          max: (mealEnergy * t.maxPct) / 100 / kcalPerGram,
        }
        break
      }
    }
  }
  return result
}
