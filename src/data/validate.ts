import type { GameData } from '../domain/types'

export type ValidationReport = {
  errors: string[]
  warnings: string[]
}

function duplicates(ids: string[]): string[] {
  const seen = new Set<string>()
  const dup = new Set<string>()
  for (const id of ids) {
    if (seen.has(id)) dup.add(id)
    seen.add(id)
  }
  return [...dup]
}

/**
 * スキーマでは確かめられない、データどうしのつながりを確かめる。
 * - errors：直さないとゲームが動かないもの
 * - warnings：動くが、リリース前に直すもの（まだ原本で確かめていない値など）
 */
export function validateGameData(data: GameData): ValidationReport {
  const errors: string[] = []
  const warnings: string[] = []

  const collections = {
    foods: data.foods,
    dishes: data.dishes,
    dri: data.dri,
    customers: data.customers,
    stages: data.stages,
    tips: data.tips,
    objectives: data.objectives,
  }
  for (const [name, items] of Object.entries(collections)) {
    for (const id of duplicates(items.map((i) => i.id))) errors.push(`${name}: id "${id}" が重なっている`)
  }
  for (const code of duplicates(data.foods.map((f) => f.mextCode))) {
    warnings.push(`foods: 食品番号 ${code} が複数の食品で使われている`)
  }

  const foodIds = new Set(data.foods.map((f) => f.id))
  const dishIds = new Set(data.dishes.map((d) => d.id))
  const driById = new Map(data.dri.map((d) => [d.id, d]))
  const customerIds = new Set(data.customers.map((c) => c.id))
  const objectiveIds = new Set(data.objectives.map((o) => o.id))

  for (const dish of data.dishes) {
    for (const ing of dish.ingredients) {
      if (!foodIds.has(ing.foodId)) errors.push(`dishes/${dish.id}: 食品 "${ing.foodId}" が foods にない`)
    }
  }

  for (const c of data.customers) {
    const dri = driById.get(c.driId)
    if (!dri) {
      errors.push(`customers/${c.id}: 摂取基準 "${c.driId}" が dri にない`)
      continue
    }
    if (c.age < dri.ageMin || c.age > dri.ageMax) {
      errors.push(`customers/${c.id}: ${c.age}歳は摂取基準 "${dri.id}"（${dri.ageMin}〜${dri.ageMax}歳）に合わない`)
    }
    if (c.sex !== dri.sex) errors.push(`customers/${c.id}: 性別が摂取基準 "${dri.id}" と合わない`)
    if (c.activityLevel !== dri.activityLevel) {
      errors.push(`customers/${c.id}: 身体活動レベルが摂取基準 "${dri.id}" と合わない`)
    }
    if (c.condition !== dri.condition) errors.push(`customers/${c.id}: 妊娠などの条件が摂取基準 "${dri.id}" と合わない`)
  }

  const dishTags = new Set(data.dishes.flatMap((d) => d.tags))
  for (const c of data.customers) {
    for (const tag of [...c.likes, ...c.dislikes]) {
      if (!dishTags.has(tag)) warnings.push(`customers/${c.id}: タグ "${tag}" がついた料理が1つもない`)
    }
  }

  for (const d of data.dri) {
    if (!d.daily.energy) errors.push(`dri/${d.id}: エネルギーの目標がない`)
  }

  const orders = data.stages.map((s) => String(s.order))
  for (const o of duplicates(orders)) errors.push(`stages: order ${o} が重なっている`)

  for (const s of data.stages) {
    for (const cid of s.customerIds) {
      if (!customerIds.has(cid)) errors.push(`stages/${s.id}: お客さん "${cid}" が customers にない`)
    }
    for (const did of s.availableDishIds) {
      if (!dishIds.has(did)) errors.push(`stages/${s.id}: 料理 "${did}" が dishes にない`)
    }
    for (const oid of s.objectiveIds) {
      if (!objectiveIds.has(oid)) errors.push(`stages/${s.id}: 学習目標 "${oid}" が objectives にない`)
    }
    const available = data.dishes.filter((d) => s.availableDishIds.includes(d.id))
    for (const cat of ['staple', 'main', 'side'] as const) {
      if (!available.some((d) => d.category === cat)) warnings.push(`stages/${s.id}: 区分 "${cat}" の料理が1つもない`)
    }
    for (const cid of s.customerIds) {
      const customer = data.customers.find((c) => c.id === cid)
      const dri = customer && driById.get(customer.driId)
      for (const key of s.scoredNutrients ?? []) {
        if (dri && !dri.daily[key]) errors.push(`stages/${s.id}: 評価する "${key}" の目標が摂取基準 "${dri.id}" にない`)
      }
    }
  }

  for (const t of data.tips) {
    for (const oid of t.objectiveIds) {
      if (!objectiveIds.has(oid)) errors.push(`tips/${t.id}: 学習目標 "${oid}" が objectives にない`)
    }
  }

  const unverifiedFoods = data.foods.filter((f) => !f.verified).length
  const unverifiedDri = data.dri.filter((d) => !d.verified).length
  if (unverifiedFoods > 0) warnings.push(`foods: 原本でまだ確かめていない食品が ${unverifiedFoods} 件ある`)
  if (unverifiedDri > 0) warnings.push(`dri: 原本でまだ確かめていない摂取基準が ${unverifiedDri} 件ある`)

  return { errors, warnings }
}
