import { describe, expect, it } from 'vitest'
import { gameData } from '@/data'

/**
 * 原本（成分表・食事摂取基準）の値を、いくつか抜き出して確かめる。
 * データを作り直したときに、列のずれや読みまちがいに気づくためのテスト。
 */
const food = (id: string) => {
  const f = gameData.foods.find((x) => x.id === id)
  if (!f) throw new Error(id)
  return f
}
const dri = (id: string) => {
  const d = gameData.dri.find((x) => x.id === id)
  if (!d) throw new Error(id)
  return d
}

describe('食品成分表（八訂）増補2023年', () => {
  it.each([
    ['rice-cooked', '01088', 'energy', 156],
    ['rice-cooked', '01088', 'carbohydrate', 37.1],
    ['egg', '12004', 'vitaminA', 210],
    ['milk', '13003', 'calcium', 110],
    ['miso', '17045', 'salt', 12.4],
    ['soy-sauce', '17007', 'salt', 14.5],
    ['chicken-liver', '11232', 'iron', 9.0],
    ['ketchup', '17036', 'energy', 116], // 令和8年3月27日の正誤表で 104 → 116
  ] as const)('%s（%s）の %s は %d', (id, code, key, value) => {
    const f = food(id)
    expect(f.mextCode).toBe(code)
    expect(f.per100g[key]).toBeCloseTo(value, 5)
  })

  it('すべての食品が原本から作られている', () => {
    expect(gameData.foods.filter((f) => !f.verified)).toEqual([])
  })
})

describe('日本人の食事摂取基準（2025年版）', () => {
  it('15〜17歳の推定エネルギー必要量（男性ふつう 2850、男性高い 3150、女性ふつう 2300）', () => {
    expect(dri('m15-17-pal2').daily.energy).toEqual({ kind: 'energy', value: 2850 })
    expect(dri('m15-17-pal3').daily.energy).toEqual({ kind: 'energy', value: 3150 })
    expect(dri('f15-17-pal2').daily.energy).toEqual({ kind: 'energy', value: 2300 })
  })

  it('15〜17歳女性の鉄（月経あり）は 11.0mg', () => {
    expect(dri('f15-17-pal2').daily.iron).toMatchObject({ kind: 'atLeast', value: 11.0 })
  })

  it('妊娠中期は付加量を加える（エネルギー +250、葉酸 +240、鉄は月経なし 6.0 + 8.5）', () => {
    const d = dri('f30-49-pal2-pregnant-mid')
    expect(d.daily.energy).toEqual({ kind: 'energy', value: 2300 })
    expect(d.daily.folate).toMatchObject({ value: 480 })
    expect(d.daily.iron).toMatchObject({ value: 14.5 })
  })

  it('65〜74歳のたんぱく質の目標量は 15〜20%エネルギー', () => {
    expect(dri('m65-74-pal2').daily.protein).toEqual({ kind: 'energyRatio', minPct: 15, maxPct: 20 })
  })

  it('すべての摂取基準が原本で確かめてある', () => {
    expect(gameData.dri.filter((d) => !d.verified)).toEqual([])
  })
})
