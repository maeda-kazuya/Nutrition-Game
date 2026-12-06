import { describe, expect, it } from 'vitest'
import { gameData, rawGameData } from '@/data'
import { parseGameData } from '@/data/load'
import { validateGameData } from '@/data/validate'
import type { GameData } from '@/domain/types'

describe('同梱データ', () => {
  it('スキーマに合っていて、つながりのエラーがない', () => {
    const report = validateGameData(gameData)
    expect(report.errors).toEqual([])
  })

  it('食品番号は5けたの数字', () => {
    for (const f of gameData.foods) expect(f.mextCode).toMatch(/^\d{5}$/)
  })
})

describe('parseGameData', () => {
  it('値がマイナスの食品は受け付けない', () => {
    const foods = structuredClone(rawGameData.foods)
    foods[0].per100g.energy = -1
    expect(() => parseGameData({ ...rawGameData, foods })).toThrow()
  })

  it('特定原材料にないアレルゲンは受け付けない', () => {
    const foods = structuredClone(rawGameData.foods) as unknown as Array<{ allergens: string[] }>
    foods[0].allergens = ['soy']
    expect(() => parseGameData({ ...rawGameData, foods })).toThrow()
  })
})

describe('validateGameData', () => {
  const clone = (): GameData => structuredClone(gameData)

  it('料理の材料が foods にないとエラー', () => {
    const data = clone()
    data.dishes[0].ingredients.push({ foodId: 'missing', grams: 10 })
    expect(validateGameData(data).errors.join('\n')).toMatch(/missing/)
  })

  it('お客さんの年齢が摂取基準の区分に合わないとエラー', () => {
    const data = clone()
    data.customers[0].age = 40
    expect(validateGameData(data).errors.join('\n')).toMatch(/40歳/)
  })

  it('ステージの料理が dishes にないとエラー', () => {
    const data = clone()
    data.stages[0].availableDishIds.push('ghost-dish')
    expect(validateGameData(data).errors.join('\n')).toMatch(/ghost-dish/)
  })

  it('id が重なるとエラー', () => {
    const data = clone()
    data.foods.push({ ...data.foods[0] })
    expect(validateGameData(data).errors.join('\n')).toMatch(/重なっている/)
  })

  it('原本で確かめていない値は警告になる', () => {
    const data = clone()
    data.foods.forEach((f) => (f.verified = false))
    expect(validateGameData(data).warnings.join('\n')).toMatch(/まだ確かめていない/)
  })
})
