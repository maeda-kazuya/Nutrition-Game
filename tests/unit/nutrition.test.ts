import { describe, expect, it } from 'vitest'
import { dishPrice, resolveMealTargets, sumDishNutrients, sumMenuNutrients } from '@/domain/nutrition'
import { NUTRIENT_KEYS, type Dish, type DriEntry, type Food, type Nutrients } from '@/domain/types'

// 計算のテストは、ゲームデータが変わっても壊れないように、ここで作った食品と料理を使う
const nutrients = (partial: Partial<Nutrients>): Nutrients =>
  ({ ...Object.fromEntries(NUTRIENT_KEYS.map((k) => [k, 0])), ...partial }) as Nutrients

const food = (id: string, per100g: Partial<Nutrients>, pricePer100g: number): Food => ({
  id,
  mextCode: '00000',
  mextName: id,
  name: id,
  foodGroup: null,
  per100g: nutrients(per100g),
  allergens: [],
  pricePer100g,
  verified: true,
})

const foods: Food[] = [
  food('rice', { energy: 156, carbohydrate: 37.1 }, 60),
  food('chicken', { energy: 105, protein: 23.3, salt: 0.1 }, 180),
  food('oil', { energy: 886, fat: 97.2 }, 80),
  food('soy', { energy: 76, salt: 14.5, calcium: 29 }, 80),
]

const dish = (id: string, ingredients: [string, number][]): Dish => ({
  id,
  name: id,
  category: 'main',
  ingredients: ingredients.map(([foodId, grams]) => ({ foodId, grams })),
  cookingMethod: 'none',
  tags: [],
})

const rice150 = dish('rice150', [['rice', 150]])
const saute = dish('saute', [
  ['chicken', 100],
  ['oil', 4],
  ['soy', 6],
])

describe('sumDishNutrients', () => {
  it('ごはん150gのエネルギーは 156kcal/100g × 1.5 = 234kcal', () => {
    const n = sumDishNutrients(rice150, foods)
    expect(n.energy).toBeCloseTo(234, 5)
    expect(n.carbohydrate).toBeCloseTo(37.1 * 1.5, 5)
  })

  it('材料が複数ある料理は、それぞれのグラム数で合計する', () => {
    const n = sumDishNutrients(saute, foods)
    expect(n.energy).toBeCloseTo(105 + 886 * 0.04 + 76 * 0.06, 5)
    expect(n.salt).toBeCloseTo(0.1 + 14.5 * 0.06, 5)
  })

  it('材料が foods にないときは例外を投げる', () => {
    expect(() => sumDishNutrients(dish('broken', [['no-such-food', 10]]), foods)).toThrow(/no-such-food/)
  })
})

describe('sumMenuNutrients', () => {
  it('献立の合計は料理ごとの合計の和になる', () => {
    const total = sumMenuNutrients([rice150, saute], foods)
    expect(total.energy).toBeCloseTo(sumDishNutrients(rice150, foods).energy + sumDishNutrients(saute, foods).energy, 5)
  })
})

describe('dishPrice', () => {
  it('材料の値段から計算して丸める（ごはん150g × 60円/100g = 90円）', () => {
    expect(dishPrice(rice150, foods)).toBe(90)
  })
  it('priceOverride があればそれを使う', () => {
    expect(dishPrice({ ...rice150, priceOverride: 100 }, foods)).toBe(100)
  })
})

describe('resolveMealTargets', () => {
  const dri: DriEntry = {
    id: 'test',
    label: 'test',
    ageMin: 15,
    ageMax: 17,
    sex: 'male',
    activityLevel: 2,
    source: 'test',
    verified: false,
    daily: {
      energy: { kind: 'energy', value: 3000 },
      fat: { kind: 'energyRatio', minPct: 20, maxPct: 30 },
      protein: { kind: 'energyRatio', minPct: 13, maxPct: 20 },
      calcium: { kind: 'atLeast', value: 900, basis: 'RDA' },
      salt: { kind: 'atMost', value: 7.5, basis: 'DG' },
    },
  }
  const t = resolveMealTargets(dri)

  it('エネルギーは1日の1/3', () => {
    expect(t.energy).toEqual({ min: 1000, max: 1000 })
  })
  it('脂質 20〜30%エネルギーは、1000kcal × 20〜30% ÷ 9kcal/g', () => {
    expect(t.fat?.min).toBeCloseTo(200 / 9, 5)
    expect(t.fat?.max).toBeCloseTo(300 / 9, 5)
  })
  it('たんぱく質は 4kcal/g で直す', () => {
    expect(t.protein?.min).toBeCloseTo(130 / 4, 5)
    expect(t.protein?.max).toBeCloseTo(50, 5)
  })
  it('atLeast は下限だけ、atMost は上限だけになる', () => {
    expect(t.calcium).toEqual({ min: 300 })
    expect(t.salt).toEqual({ max: 2.5 })
  })
  it('目標がない栄養素は含まない', () => {
    expect(t.iron).toBeUndefined()
  })
  it('エネルギーの目標がないと例外を投げる', () => {
    expect(() => resolveMealTargets({ ...dri, daily: { calcium: dri.daily.calcium } })).toThrow()
  })
})
