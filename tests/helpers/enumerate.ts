import type { Dish, MenuSlots } from '../../src/domain/types'

/**
 * ステージで作れる献立をすべて挙げる（主食1品、主菜1品〜枠の数、副菜0〜枠の数、汁物・その他0〜枠の数）。
 * スコアの調整と「★3に届くか」のテストに使う。
 */
export function* enumerateMenus(dishes: Dish[], slots: MenuSlots): Generator<Dish[]> {
  const by = (c: Dish['category']) => dishes.filter((d) => d.category === c)
  const choose = <T>(items: T[], min: number, max: number): T[][] => {
    const out: T[][] = []
    const rec = (start: number, acc: T[]) => {
      if (acc.length >= min) out.push(acc)
      if (acc.length === max) return
      for (let i = start; i < items.length; i++) rec(i + 1, [...acc, items[i]])
    }
    rec(0, [])
    return out
  }
  const staples = choose(by('staple'), 1, Math.min(1, slots.staple))
  const mains = choose(by('main'), 1, slots.main)
  const sides = choose(by('side'), 0, slots.side)
  const soups = choose(by('soup'), 0, slots.soup)
  const extras = choose(by('extra'), 0, slots.extra)
  for (const a of staples)
    for (const b of mains)
      for (const c of sides) for (const d of soups) for (const e of extras) yield [...a, ...b, ...c, ...d, ...e]
}
