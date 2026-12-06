import { describe, expect, it } from 'vitest'
import { gameData } from '@/data'
import { dishPrice, resolveMealTargets, sumDishNutrients, sumMenuNutrients } from '@/domain/nutrition'
import type { Dish, DriEntry } from '@/domain/types'

const dish = (id: string): Dish => {
  const d = gameData.dishes.find((x) => x.id === id)
  if (!d) throw new Error(id)
  return d
}

describe('sumDishNutrients', () => {
  it('ごはん150gのエネルギーは 156kcal/100g × 1.5 = 234kcal', () => {
    const n = sumDishNutrients(dish('rice'), gameData.foods)
    expect(n.energy).toBeCloseTo(234, 5)
    expect(n.carbohydrate).toBeCloseTo(37.1 * 1.5, 5)
  })

  it('材料が複数ある料理は、それぞれのグラム数で合計する', () => {
    // 鶏むね肉100g + 調合油4g + しょうゆ6g
    const n = sumDishNutrients(dish('chicken-saute'), gameData.foods)
    expect(n.energy).toBeCloseTo(105 + 886 * 0.04 + 77 * 0.06, 5)
    expect(n.salt).toBeCloseTo(0.1 + 14.5 * 0.06, 5)
  })

  it('材料が foods にないときは例外を投げる', () => {
    const broken: Dish = { ...dish('rice'), ingredients: [{ foodId: 'no-such-food', grams: 10 }] }
    expect(() => sumDishNutrients(broken, gameData.foods)).toThrow(/no-such-food/)
  })
})

describe('sumMenuNutrients', () => {
  it('献立の合計は料理ごとの合計の和になる', () => {
    const menu = [dish('rice'), dish('grilled-salmon'), dish('spinach-ohitashi'), dish('tofu-miso-soup')]
    const total = sumMenuNutrients(menu, gameData.foods)
    const expected = menu.reduce((s, d) => s + sumDishNutrients(d, gameData.foods).calcium, 0)
    expect(total.calcium).toBeCloseTo(expected, 5)
  })
})

describe('dishPrice', () => {
  it('材料の値段から計算して丸める（ごはん150g × 40円/100g = 60円）', () => {
    expect(dishPrice(dish('rice'), gameData.foods)).toBe(60)
  })
  it('priceOverride があればそれを使う', () => {
    expect(dishPrice({ ...dish('rice'), priceOverride: 100 }, gameData.foods)).toBe(100)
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
