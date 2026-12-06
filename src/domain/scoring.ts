/**
 * 献立のスコア計算（docs/game-design.md 4章）。React を使わない純粋な関数だけを置く。
 *
 * 合計100点 = 栄養50 + 構成20 + 満足度20 + コスト10。
 * お客さんのアレルゲンが入っていたら0点（失敗）。
 */
import { findAllergenViolations, type AllergenViolation } from './allergens'
import { canAddDish, menuPrice } from './menu'
import { dishFoodGroups, resolveMealTargets, sumMenuNutrients, type MealTarget } from './nutrition'
import {
  NUTRIENT_KEYS,
  type Customer,
  type Dish,
  type DishCategory,
  type DriEntry,
  type Food,
  type FoodGroup,
  type MenuSlots,
  type NutrientKey,
  type Nutrients,
} from './types'

/** ステージで指定がないときに評価する栄養素（葉酸以外の11項目） */
export const DEFAULT_SCORED_NUTRIENTS: readonly NutrientKey[] = NUTRIENT_KEYS.filter((k) => k !== 'folate')

export const SCORE_MAX = { nutrition: 50, structure: 20, satisfaction: 20, cost: 10 } as const

/** ★1・★2・★3 になる点 */
export const STAR_THRESHOLDS = [60, 75, 90] as const

/**
 * 栄養素ごとの点の付け方（0〜1）。「満点の範囲」と「0点になるところ」を、目標に対する割合で書く。
 * - energy：目標の 80〜120% で満点。40% と 160% で 0点
 * - range（たんぱく質・脂質・炭水化物）：範囲の中で満点。下限の 25%、上限の 150% で 0点
 * - atLeast：目標の 80% 以上で満点。0% で 0点
 * - atMost（食塩）：目標以下で満点。目標の 250% で 0点
 *
 * 第4週の見直し：range の下限側（50% → 25%）と atMost（200% → 250%）をゆるめた。
 * 一汁三菜の定食で、脂質や食塩だけで大きく点が下がりすぎないようにするため（docs/paper-prototype.md 5章）。
 */
export const CURVES = {
  energy: { fullMin: 0.8, fullMax: 1.2, zeroLow: 0.4, zeroHigh: 1.6 },
  range: { zeroLow: 0.25, zeroHigh: 1.5 },
  atLeast: { full: 0.8 },
  atMost: { zero: 2.5 },
} as const

export type TargetKind = 'energy' | 'range' | 'atLeast' | 'atMost'

/** 目標に対してどうか。low=足りない、ok=満点の範囲、high=多すぎる */
export type NutrientStatus = 'low' | 'ok' | 'high'

export type NutrientResult = {
  key: NutrientKey
  value: number
  target: MealTarget
  kind: TargetKind
  /**
   * グラフ用の割合（1 = 目標どおり）。
   * energy は目標値、atLeast は下限、atMost は上限で割る。range は範囲の中なら 1、外ならはみ出した側の境目で割る
   */
  ratio: number
  /** 0〜1 */
  score: number
  status: NutrientStatus
}

const clamp01 = (x: number) => Math.max(0, Math.min(1, x))
/** x が x0 のとき 0、x1 のとき 1 になる直線（範囲の外は 0 か 1） */
const ramp = (x: number, x0: number, x1: number) => clamp01((x - x0) / (x1 - x0))

export function targetKind(key: NutrientKey, target: MealTarget): TargetKind {
  if (key === 'energy') return 'energy'
  if (target.min !== undefined && target.max !== undefined) return 'range'
  if (target.min !== undefined) return 'atLeast'
  return 'atMost'
}

/** 栄養素1つの点（0〜1）と、目標に対する状態 */
export function scoreNutrient(key: NutrientKey, value: number, target: MealTarget): NutrientResult {
  const kind = targetKind(key, target)
  const base = { key, value, target, kind }
  switch (kind) {
    case 'energy': {
      const c = CURVES.energy
      const ratio = value / (target.min ?? 1)
      if (ratio < c.fullMin) return { ...base, ratio, score: ramp(ratio, c.zeroLow, c.fullMin), status: 'low' }
      if (ratio > c.fullMax) return { ...base, ratio, score: 1 - ramp(ratio, c.fullMax, c.zeroHigh), status: 'high' }
      return { ...base, ratio, score: 1, status: 'ok' }
    }
    case 'range': {
      const c = CURVES.range
      const min = target.min ?? 0
      const max = target.max ?? Infinity
      if (value < min) {
        return { ...base, ratio: value / min, score: ramp(value, min * c.zeroLow, min), status: 'low' }
      }
      if (value > max) {
        return { ...base, ratio: value / max, score: 1 - ramp(value, max, max * c.zeroHigh), status: 'high' }
      }
      return { ...base, ratio: 1, score: 1, status: 'ok' }
    }
    case 'atLeast': {
      const ratio = value / (target.min ?? 1)
      const score = ramp(ratio, 0, CURVES.atLeast.full)
      return { ...base, ratio, score, status: score < 1 ? 'low' : 'ok' }
    }
    case 'atMost': {
      const ratio = value / (target.max ?? 1)
      if (ratio <= 1) return { ...base, ratio, score: 1, status: 'ok' }
      return { ...base, ratio, score: 1 - ramp(ratio, 1, CURVES.atMost.zero), status: 'high' }
    }
  }
}

export type StructureResult = {
  /** 主食・主菜・副菜・汁物がそろっているか */
  has: Record<Exclude<DishCategory, 'extra'>, boolean>
  foodGroups: FoodGroup[]
  score: number
}

/** 構成の点：主食・主菜・副菜 各4点、汁物2点、6つの基礎食品群 1群につき1点（最大20点） */
export function scoreStructure(dishes: Dish[], foods: Food[]): StructureResult {
  const cats = new Set(dishes.map((d) => d.category))
  const has = { staple: cats.has('staple'), main: cats.has('main'), side: cats.has('side'), soup: cats.has('soup') }
  const foodGroups = [...new Set(dishes.flatMap((d) => dishFoodGroups(d, foods)))].sort()
  const score = (has.staple ? 4 : 0) + (has.main ? 4 : 0) + (has.side ? 4 : 0) + (has.soup ? 2 : 0) + foodGroups.length
  return { has, foodGroups, score: Math.min(SCORE_MAX.structure, score) }
}

export type SatisfactionResult = {
  liked: Dish[]
  disliked: Dish[]
  score: number
}

/** 満足度の点：10点 ＋ 好きな料理 × 5点 − 苦手な料理 × 5点（0〜20点） */
export function scoreSatisfaction(dishes: Dish[], customer: Pick<Customer, 'likes' | 'dislikes'>): SatisfactionResult {
  const liked = dishes.filter((d) => d.tags.some((t) => customer.likes.includes(t)))
  const disliked = dishes.filter((d) => d.tags.some((t) => customer.dislikes.includes(t)))
  const score = Math.max(0, Math.min(SCORE_MAX.satisfaction, 10 + 5 * liked.length - 5 * disliked.length))
  return { liked, disliked, score }
}

export type CostResult = {
  price: number
  budget: number
  score: number
}

/** コストの点：予算以内なら10点。予算を10%こえるごとに −2点（こえた分は切り上げ） */
export function scoreCost(price: number, budget: number): CostResult {
  if (price <= budget) return { price, budget, score: SCORE_MAX.cost }
  // 浮動小数の誤差が出ないよう、整数で計算する（例：800円の予算で880円 → ちょうど1段階）
  const steps = Math.ceil(((price - budget) * 10) / budget)
  return { price, budget, score: Math.max(0, SCORE_MAX.cost - 2 * steps) }
}

export type Stars = 0 | 1 | 2 | 3

export function starsFor(total: number): Stars {
  if (total >= STAR_THRESHOLDS[2]) return 3
  if (total >= STAR_THRESHOLDS[1]) return 2
  if (total >= STAR_THRESHOLDS[0]) return 1
  return 0
}

export type MenuScore = {
  nutrients: NutrientResult[]
  nutrition: number
  structure: StructureResult
  satisfaction: SatisfactionResult
  cost: CostResult
  allergenViolations: AllergenViolation[]
  /** アレルゲンが入っていたら true（合計0点） */
  failed: boolean
  total: number
  stars: Stars
  totals: Nutrients
}

export type ScoreInput = {
  dishes: Dish[]
  customer: Customer
  dri: DriEntry
  foods: Food[]
  budget: number
  scoredNutrients?: readonly NutrientKey[]
}

/** 献立1つ（お客さん1人分）の点を出す */
export function scoreMenu(input: ScoreInput): MenuScore {
  const { dishes, customer, dri, foods, budget } = input
  const targets = resolveMealTargets(dri)
  // ステージで指定がなければ、既定の11項目のうち摂取基準に目標があるものを評価する
  const scored = input.scoredNutrients ?? DEFAULT_SCORED_NUTRIENTS.filter((k) => targets[k])
  const totals = sumMenuNutrients(dishes, foods)

  const nutrients = scored.map((key) => {
    const target = targets[key]
    if (!target) throw new Error(`摂取基準 "${dri.id}" に "${key}" の目標がない`)
    return scoreNutrient(key, totals[key], target)
  })
  const nutrition =
    nutrients.length === 0 ? 0 : (SCORE_MAX.nutrition * nutrients.reduce((s, n) => s + n.score, 0)) / nutrients.length

  const structure = scoreStructure(dishes, foods)
  const satisfaction = scoreSatisfaction(dishes, customer)
  const cost = scoreCost(menuPrice(dishes, foods), budget)
  const allergenViolations = findAllergenViolations(dishes, customer.allergens, foods)
  const failed = allergenViolations.length > 0

  // 表示とそろえるため、合計は小数第1位に丸める
  const raw = nutrition + structure.score + satisfaction.score + cost.score
  const total = failed ? 0 : Math.round(raw * 10) / 10
  return {
    nutrients,
    nutrition,
    structure,
    satisfaction,
    cost,
    allergenViolations,
    failed,
    total,
    stars: starsFor(total),
    totals,
  }
}

/**
 * いまの献立に1品足すなら、どれが一番点が上がるか。
 * 枠があいていて、アレルゲンが入っていない料理から選ぶ。上がる料理がなければ undefined
 */
export function suggestDish(
  input: ScoreInput,
  candidates: Dish[],
  slots: MenuSlots,
): { dish: Dish; score: MenuScore } | undefined {
  const current = scoreMenu(input).total
  let best: { dish: Dish; score: MenuScore } | undefined
  for (const dish of candidates) {
    if (!canAddDish(input.dishes, dish, slots).ok) continue
    if (findAllergenViolations([dish], input.customer.allergens, input.foods).length > 0) continue
    const score = scoreMenu({ ...input, dishes: [...input.dishes, dish] })
    if (score.total > current && (!best || score.total > best.score.total)) best = { dish, score }
  }
  return best
}

/** いちばん点の低い栄養素（満点のものは除く）。ふりかえりで「何が足りないか」を伝えるのに使う */
export function weakestNutrients(score: MenuScore, limit = 2): NutrientResult[] {
  return score.nutrients
    .filter((n) => n.score < 1)
    .sort((a, b) => a.score - b.score)
    .slice(0, limit)
}

export type StageScore = {
  perCustomer: MenuScore[]
  /** お客さんの点の平均 */
  total: number
  /** 1人でもアレルゲンが入っていたら0（失敗） */
  stars: Stars
  failed: boolean
}

/** 何人かのお客さんがいるステージの点。1人ずつの点の平均 */
export function combineStageScore(perCustomer: MenuScore[]): StageScore {
  const failed = perCustomer.some((s) => s.failed)
  const avg = perCustomer.length === 0 ? 0 : perCustomer.reduce((s, x) => s + x.total, 0) / perCustomer.length
  const total = Math.round(avg * 10) / 10
  return { perCustomer, total, failed, stars: failed ? 0 : starsFor(total) }
}
