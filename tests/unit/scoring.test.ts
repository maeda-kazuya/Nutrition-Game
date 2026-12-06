import { describe, expect, it } from 'vitest'
import { dishAllergens, findAllergenViolations } from '@/domain/allergens'
import { canAddDish, budgetPerCustomer, stageSlots } from '@/domain/menu'
import {
  combineStageScore,
  scoreCost,
  scoreMenu,
  scoreNutrient,
  scoreSatisfaction,
  scoreStructure,
  starsFor,
  suggestDish,
  weakestNutrients,
} from '@/domain/scoring'
import {
  DEFAULT_SLOTS,
  NUTRIENT_KEYS,
  type Customer,
  type Dish,
  type DriEntry,
  type Food,
  type Nutrients,
  type Stage,
} from '@/domain/types'

const nutrients = (partial: Partial<Nutrients>): Nutrients =>
  ({ ...Object.fromEntries(NUTRIENT_KEYS.map((k) => [k, 0])), ...partial }) as Nutrients

const food = (
  id: string,
  group: Food['foodGroup'],
  per100g: Partial<Nutrients>,
  allergens: Food['allergens'] = [],
): Food => ({
  id,
  mextCode: '00000',
  mextName: id,
  name: id,
  foodGroup: group,
  per100g: nutrients(per100g),
  allergens,
  pricePer100g: 100,
  verified: true,
})

const foods: Food[] = [
  food('rice', 5, { energy: 300, carbohydrate: 60 }),
  food('egg', 1, { energy: 150, protein: 12, fat: 10 }, ['egg']),
  food('greens', 3, { energy: 20, fiber: 3, vitaminC: 40 }),
  food('miso', null, { energy: 200, salt: 12 }),
]

const dish = (id: string, category: Dish['category'], foodId: string, grams: number, tags: string[] = []): Dish => ({
  id,
  name: id,
  category,
  ingredients: [{ foodId, grams }],
  cookingMethod: 'none',
  tags,
})

const rice = dish('rice', 'staple', 'rice', 100) // 100円
const omelet = dish('omelet', 'main', 'egg', 100, ['egg']) // 100円
const salad = dish('salad', 'side', 'greens', 100, ['vegetable'])
const soup = dish('soup', 'soup', 'miso', 10)
const salad2 = dish('salad2', 'side', 'greens', 50)
const salad3 = dish('salad3', 'side', 'greens', 30)

// 1日 900kcal → 1食 300kcal。たんぱく質13〜20%E、脂質20〜30%E、炭水化物50〜65%E
const dri: DriEntry = {
  id: 'test',
  label: 'test',
  ageMin: 0,
  ageMax: 99,
  sex: 'female',
  activityLevel: 2,
  daily: {
    energy: { kind: 'energy', value: 900 },
    protein: { kind: 'energyRatio', minPct: 13, maxPct: 20 },
    fat: { kind: 'energyRatio', minPct: 20, maxPct: 30 },
    carbohydrate: { kind: 'energyRatio', minPct: 50, maxPct: 65 },
    fiber: { kind: 'atLeast', value: 9, basis: 'DG' },
    vitaminC: { kind: 'atLeast', value: 60, basis: 'RDA' },
    salt: { kind: 'atMost', value: 6, basis: 'DG' },
  },
  source: 'test',
  verified: true,
}

const customer: Customer = {
  id: 'c',
  name: 'c',
  age: 16,
  sex: 'female',
  activityLevel: 2,
  driId: 'test',
  allergens: [],
  likes: ['vegetable'],
  dislikes: ['egg'],
  greeting: 'hi',
}

describe('scoreNutrient', () => {
  it('エネルギーは目標の80〜120%で満点、40%と160%で0点', () => {
    const t = { min: 1000, max: 1000 }
    expect(scoreNutrient('energy', 800, t).score).toBe(1)
    expect(scoreNutrient('energy', 1200, t).score).toBe(1)
    expect(scoreNutrient('energy', 600, t).score).toBeCloseTo(0.5)
    expect(scoreNutrient('energy', 400, t).score).toBe(0)
    expect(scoreNutrient('energy', 1400, t).score).toBeCloseTo(0.5)
    expect(scoreNutrient('energy', 1600, t).score).toBe(0)
    expect(scoreNutrient('energy', 700, t).status).toBe('low')
    expect(scoreNutrient('energy', 1300, t).status).toBe('high')
  })

  it('範囲のある栄養素は、範囲の中で満点。下限の25%と上限の150%で0点', () => {
    const t = { min: 20, max: 30 }
    expect(scoreNutrient('fat', 20, t).score).toBe(1)
    expect(scoreNutrient('fat', 30, t)).toMatchObject({ score: 1, ratio: 1, status: 'ok' })
    expect(scoreNutrient('fat', 5, t).score).toBe(0)
    expect(scoreNutrient('fat', 12.5, t).score).toBeCloseTo(0.5)
    expect(scoreNutrient('fat', 37.5, t).score).toBeCloseTo(0.5)
    expect(scoreNutrient('fat', 45, t).score).toBe(0)
    expect(scoreNutrient('fat', 10, t).ratio).toBeCloseTo(0.5)
  })

  it('「これ以上」の栄養素は、目標の80%以上で満点', () => {
    const t = { min: 10 }
    expect(scoreNutrient('iron', 8, t)).toMatchObject({ score: 1, status: 'ok' })
    expect(scoreNutrient('iron', 4, t).score).toBeCloseTo(0.5)
    expect(scoreNutrient('iron', 0, t).score).toBe(0)
    expect(scoreNutrient('iron', 30, t).score).toBe(1)
  })

  it('食塩は目標以下で満点、目標の250%で0点', () => {
    const t = { max: 2 }
    expect(scoreNutrient('salt', 0.5, t).score).toBe(1)
    expect(scoreNutrient('salt', 2, t).score).toBe(1)
    expect(scoreNutrient('salt', 3.5, t)).toMatchObject({ status: 'high' })
    expect(scoreNutrient('salt', 3.5, t).score).toBeCloseTo(0.5)
    expect(scoreNutrient('salt', 5, t).score).toBe(0)
  })
})

describe('構成・満足度・コスト・★', () => {
  it('構成：主食・主菜・副菜は4点、汁物は2点、食品群は1群1点', () => {
    const r = scoreStructure([rice, omelet, salad, soup], foods)
    expect(r.has).toEqual({ staple: true, main: true, side: true, soup: true })
    expect(r.foodGroups).toEqual([1, 3, 5]) // みそは群なし
    expect(r.score).toBe(4 + 4 + 4 + 2 + 3)
    expect(scoreStructure([rice], foods).score).toBe(4 + 1)
  })

  it('満足度：10点から、好きな料理で+5、苦手な料理で−5（0〜20点）', () => {
    expect(scoreSatisfaction([rice], customer).score).toBe(10)
    expect(scoreSatisfaction([rice, salad], customer).score).toBe(15)
    expect(scoreSatisfaction([salad, omelet], customer).score).toBe(10)
    const lover = { likes: ['vegetable'], dislikes: [] }
    expect(
      scoreSatisfaction(
        [salad, salad2, salad3].map((d) => ({ ...d, tags: ['vegetable'] })),
        lover,
      ).score,
    ).toBe(20)
    expect(scoreSatisfaction([omelet, omelet, omelet], customer).score).toBe(0)
  })

  it('コスト：予算以内なら10点、10%こえるごとに−2点', () => {
    expect(scoreCost(800, 800).score).toBe(10)
    expect(scoreCost(801, 800).score).toBe(8)
    expect(scoreCost(880, 800).score).toBe(8) // ちょうど10%は1段階（浮動小数の誤差で2段階にならない）
    expect(scoreCost(881, 800).score).toBe(6)
    expect(scoreCost(1600, 800).score).toBe(0)
  })

  it('★：60点で★1、75点で★2、90点で★3', () => {
    expect([59.9, 60, 74.9, 75, 89.9, 90, 100].map(starsFor)).toEqual([0, 1, 1, 2, 2, 3, 3])
  })
})

describe('scoreMenu', () => {
  it('各項目の点を足して合計を出す', () => {
    const r = scoreMenu({ dishes: [rice, omelet, salad, soup], customer, dri, foods, budget: 1000 })
    expect(r.failed).toBe(false)
    expect(r.nutrients.map((n) => n.key)).toEqual([
      'energy',
      'protein',
      'fat',
      'carbohydrate',
      'fiber',
      'vitaminC',
      'salt',
    ])
    expect(r.total).toBeCloseTo(r.nutrition + r.structure.score + r.satisfaction.score + r.cost.score, 1)
    expect(r.totals.energy).toBeCloseTo(300 + 150 + 20 + 20)
  })

  it('評価する栄養素をステージで決められる。目標がない栄養素を指定すると例外', () => {
    const r = scoreMenu({ dishes: [rice], customer, dri, foods, budget: 1000, scoredNutrients: ['energy'] })
    expect(r.nutrients).toHaveLength(1)
    expect(() => scoreMenu({ dishes: [rice], customer, dri, foods, budget: 1000, scoredNutrients: ['iron'] })).toThrow(
      /iron/,
    )
  })

  it('アレルゲンが入っていたら0点で失敗', () => {
    const allergic = { ...customer, allergens: ['egg' as const] }
    const r = scoreMenu({ dishes: [rice, omelet, salad], customer: allergic, dri, foods, budget: 1000 })
    expect(r.failed).toBe(true)
    expect(r.total).toBe(0)
    expect(r.stars).toBe(0)
    expect(r.allergenViolations.map((v) => v.dish.id)).toEqual(['omelet'])
  })

  it('足りない栄養素と、足すと点が上がる料理を教える', () => {
    const input = { dishes: [rice, omelet], customer, dri, foods, budget: 1000 }
    const weak = weakestNutrients(scoreMenu(input))
    expect(weak[0].key).toBe('fiber')
    const s = suggestDish(input, [rice, omelet, salad, soup], DEFAULT_SLOTS)
    expect(s?.dish.id).toBe('salad')
  })

  it('アレルゲンの入った料理はすすめない', () => {
    const allergic = { ...customer, allergens: ['egg' as const], dislikes: [] }
    const s = suggestDish({ dishes: [rice], customer: allergic, dri, foods, budget: 1000 }, [omelet], DEFAULT_SLOTS)
    expect(s).toBeUndefined()
  })

  it('ステージの点はお客さんの平均。1人でもアレルゲンがあれば失敗', () => {
    const a = scoreMenu({ dishes: [rice, omelet, salad, soup], customer, dri, foods, budget: 1000 })
    const b = scoreMenu({
      dishes: [rice, omelet],
      customer: { ...customer, allergens: ['egg'] },
      dri,
      foods,
      budget: 1000,
    })
    expect(combineStageScore([a, a]).total).toBe(a.total)
    const mixed = combineStageScore([a, b])
    expect(mixed.failed).toBe(true)
    expect(mixed.stars).toBe(0)
    expect(mixed.total).toBeCloseTo(a.total / 2, 1)
  })
})

describe('アレルゲン', () => {
  it('料理のアレルゲンを材料から集める', () => {
    expect(dishAllergens(omelet, foods)).toEqual(['egg'])
    expect(dishAllergens(rice, foods)).toEqual([])
  })

  it('お客さんにアレルギーがなければ違反はない', () => {
    expect(findAllergenViolations([omelet], [], foods)).toEqual([])
    expect(findAllergenViolations([omelet, rice], ['milk', 'egg'], foods)).toEqual([
      { dish: omelet, allergens: ['egg'] },
    ])
  })
})

describe('献立の枠', () => {
  const stage: Stage = {
    id: 's',
    order: 1,
    title: 's',
    customerIds: ['a', 'b', 'c'],
    availableDishIds: [],
    budget: 2000,
    objectiveIds: ['LO1'],
    slots: { main: 2 },
    hints: [],
  }

  it('ステージの枠は既定値を上書きする', () => {
    expect(stageSlots(stage)).toEqual({ ...DEFAULT_SLOTS, main: 2 })
  })

  it('同じ料理は1回だけ、区分ごとの枠の数まで置ける', () => {
    expect(canAddDish([rice], rice, DEFAULT_SLOTS)).toEqual({ ok: false, reason: 'duplicate' })
    expect(canAddDish([salad, salad2], salad3, DEFAULT_SLOTS)).toEqual({ ok: false, reason: 'slot-full' })
    expect(canAddDish([salad], salad2, DEFAULT_SLOTS)).toEqual({ ok: true })
  })

  it('何人かのお客さんがいるステージは、予算を人数で割る', () => {
    expect(budgetPerCustomer(stage)).toBe(666)
  })
})
