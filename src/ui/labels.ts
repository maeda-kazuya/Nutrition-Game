import type { MealTarget } from '@/domain/nutrition'
import type { NutrientStatus } from '@/domain/scoring'
import { NUTRIENT_UNITS, type ActivityLevel, type NutrientKey, type Sex } from '@/domain/types'

export const TAG_LABELS: Record<string, string> = {
  bread: 'パン',
  dairy: '乳製品',
  egg: '卵料理',
  fish: '魚',
  fried: '揚げ物',
  fruit: '果物',
  meat: '肉',
  noodle: 'めん',
  rice: 'ごはん',
  seafood: '魚介',
  soup: '汁物',
  soy: '大豆',
  sweet: 'あまいもの',
  vegetable: '野菜',
}

export const SEX_LABELS: Record<Sex, string> = { male: '男性', female: '女性' }
export const ACTIVITY_LABELS: Record<ActivityLevel, string> = { 1: '低い', 2: 'ふつう', 3: '高い' }

/** グラフで使う短い名前 */
export const NUTRIENT_SHORT: Record<NutrientKey, string> = {
  energy: 'エネルギー',
  protein: 'たんぱく質',
  fat: '脂質',
  carbohydrate: '炭水化物',
  fiber: '食物繊維',
  calcium: 'カルシウム',
  iron: '鉄',
  vitaminA: 'ビタミンA',
  vitaminB1: 'ビタミンB1',
  vitaminC: 'ビタミンC',
  folate: '葉酸',
  salt: '食塩',
}

const DECIMALS: Record<NutrientKey, number> = {
  energy: 0,
  protein: 1,
  fat: 1,
  carbohydrate: 1,
  fiber: 1,
  calcium: 0,
  iron: 1,
  vitaminA: 0,
  vitaminB1: 2,
  vitaminC: 0,
  folate: 0,
  salt: 1,
}

export function formatAmount(key: NutrientKey, value: number): string {
  return `${value.toFixed(DECIMALS[key])}${NUTRIENT_UNITS[key]}`
}

export function formatTarget(key: NutrientKey, t: MealTarget): string {
  if (key === 'energy' && t.min !== undefined) return `約${formatAmount(key, t.min)}`
  if (t.min !== undefined && t.max !== undefined) {
    return `${t.min.toFixed(DECIMALS[key])}〜${formatAmount(key, t.max)}`
  }
  if (t.min !== undefined) return `${formatAmount(key, t.min)}以上`
  if (t.max !== undefined) return `${formatAmount(key, t.max)}以下`
  return ''
}

export const STATUS_LABELS: Record<NutrientStatus, { mark: string; text: string }> = {
  ok: { mark: '◎', text: 'ちょうどよい' },
  low: { mark: '▼', text: '足りない' },
  high: { mark: '▲', text: '多すぎ' },
}

export function yen(n: number): string {
  return `${n.toLocaleString('ja-JP')}円`
}
