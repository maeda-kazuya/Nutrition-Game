import { dishPrice } from './nutrition'
import {
  DEFAULT_SLOTS,
  DISH_CATEGORIES,
  type Dish,
  type DishCategory,
  type Food,
  type MenuSlots,
  type Stage,
} from './types'

/** ステージの枠の数（区分ごと） */
export function stageSlots(stage: Stage): MenuSlots {
  return { ...DEFAULT_SLOTS, ...stage.slots }
}

/** 1人あたりの予算。何人かのお客さんがいるステージは、合計の予算を人数で割る（1円未満は切り捨て） */
export function budgetPerCustomer(stage: Stage): number {
  return Math.floor(stage.budget / stage.customerIds.length)
}

export function countByCategory(dishes: Dish[]): Record<DishCategory, number> {
  const counts = Object.fromEntries(DISH_CATEGORIES.map((c) => [c, 0])) as Record<DishCategory, number>
  for (const d of dishes) counts[d.category]++
  return counts
}

export type AddCheck = { ok: true } | { ok: false; reason: 'duplicate' | 'slot-full' }

/** 献立に料理を足せるか。同じ料理は1回だけ、区分ごとの枠の数まで */
export function canAddDish(menu: Dish[], dish: Dish, slots: MenuSlots): AddCheck {
  if (menu.some((d) => d.id === dish.id)) return { ok: false, reason: 'duplicate' }
  if (countByCategory(menu)[dish.category] >= slots[dish.category]) return { ok: false, reason: 'slot-full' }
  return { ok: true }
}

export function menuPrice(dishes: Dish[], foods: Food[]): number {
  return dishes.reduce((sum, d) => sum + dishPrice(d, foods), 0)
}
