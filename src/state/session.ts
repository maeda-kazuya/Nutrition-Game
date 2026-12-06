import { budgetPerCustomer } from '@/domain/menu'
import { combineStageScore, scoreMenu, type MenuScore, type ScoreInput, type StageScore } from '@/domain/scoring'
import type { Customer, Dish, DriEntry, GameData, SaveData, Stage, Tip } from '@/domain/types'

/** ステージで使うものをまとめて引く */
export type StageContext = {
  stage: Stage
  customers: { customer: Customer; dri: DriEntry }[]
  dishes: Dish[]
  budget: number
}

export function stageContext(data: GameData, stage: Stage): StageContext {
  const customers = stage.customerIds.map((id) => {
    const customer = data.customers.find((c) => c.id === id)
    if (!customer) throw new Error(`お客さん "${id}" がいない`)
    const dri = data.dri.find((d) => d.id === customer.driId)
    if (!dri) throw new Error(`摂取基準 "${customer.driId}" がない`)
    return { customer, dri }
  })
  const dishes = stage.availableDishIds.map((id) => {
    const dish = data.dishes.find((d) => d.id === id)
    if (!dish) throw new Error(`料理 "${id}" がない`)
    return dish
  })
  return { stage, customers, dishes, budget: budgetPerCustomer(stage) }
}

export function menuDishes(ctx: StageContext, menu: string[]): Dish[] {
  return menu.map((id) => ctx.dishes.find((d) => d.id === id)).filter((d): d is Dish => d !== undefined)
}

export function scoreInput(data: GameData, ctx: StageContext, index: number, menu: string[]): ScoreInput {
  const { customer, dri } = ctx.customers[index]
  return {
    dishes: menuDishes(ctx, menu),
    customer,
    dri,
    foods: data.foods,
    budget: ctx.budget,
    scoredNutrients: ctx.stage.scoredNutrients,
  }
}

export function scoreCustomer(data: GameData, ctx: StageContext, index: number, menu: string[]): MenuScore {
  return scoreMenu(scoreInput(data, ctx, index, menu))
}

export function scoreStage(data: GameData, ctx: StageContext, menus: string[][]): StageScore {
  return combineStageScore(ctx.customers.map((_, i) => scoreCustomer(data, ctx, i, menus[i] ?? [])))
}

/** クリアしたときにもらう豆知識。ステージの学習目標に合う、まだ持っていないものを選ぶ */
export function pickTip(tips: Tip[], stage: Stage, save: SaveData): Tip | undefined {
  const related = tips.filter((t) => t.objectiveIds.some((o) => stage.objectiveIds.includes(o)))
  return related.find((t) => !save.collectedTipIds.includes(t.id)) ?? related[0]
}
