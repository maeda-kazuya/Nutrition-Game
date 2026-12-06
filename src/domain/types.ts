/**
 * ゲームで使うデータの型。
 * JSON の実行時チェックは src/data/schema.ts（zod）で行い、ここの型と一致することをコンパイル時に確かめている。
 */

/** 栄養素のキー。単位は NUTRIENT_UNITS を参照 */
export const NUTRIENT_KEYS = [
  'energy',
  'protein',
  'fat',
  'carbohydrate',
  'fiber',
  'calcium',
  'iron',
  'vitaminA',
  'vitaminB1',
  'vitaminC',
  'folate',
  'salt',
] as const
export type NutrientKey = (typeof NUTRIENT_KEYS)[number]

export const NUTRIENT_UNITS: Record<NutrientKey, string> = {
  energy: 'kcal',
  protein: 'g',
  fat: 'g',
  carbohydrate: 'g',
  fiber: 'g',
  calcium: 'mg',
  iron: 'mg',
  vitaminA: 'μgRAE',
  vitaminB1: 'mg',
  vitaminC: 'mg',
  folate: 'μg',
  salt: 'g',
}

export const NUTRIENT_LABELS: Record<NutrientKey, string> = {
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
  salt: '食塩相当量',
}

export type Nutrients = Record<NutrientKey, number>

/** 特定原材料8品目 */
export const ALLERGENS = ['shrimp', 'crab', 'walnut', 'wheat', 'buckwheat', 'egg', 'milk', 'peanut'] as const
export type Allergen = (typeof ALLERGENS)[number]

export const ALLERGEN_LABELS: Record<Allergen, string> = {
  shrimp: 'えび',
  crab: 'かに',
  walnut: 'くるみ',
  wheat: '小麦',
  buckwheat: 'そば',
  egg: '卵',
  milk: '乳',
  peanut: '落花生',
}

/** 6つの基礎食品群（1〜6）。調味料など、どの群にも入れないものは null */
export type FoodGroup = 1 | 2 | 3 | 4 | 5 | 6

export type Food = {
  id: string
  /** 日本食品標準成分表の食品番号（5けた） */
  mextCode: string
  /** 成分表での食品名（そのまま） */
  mextName: string
  /** ゲームで表示する名前 */
  name: string
  foodGroup: FoodGroup | null
  /** 可食部100gあたりの値 */
  per100g: Nutrients
  allergens: Allergen[]
  /** ゲーム内の値段（円/100g） */
  pricePer100g: number
  /** 原本と照らし合わせたか */
  verified: boolean
}

export const DISH_CATEGORIES = ['staple', 'main', 'side', 'soup', 'extra'] as const
export type DishCategory = (typeof DISH_CATEGORIES)[number]

export const DISH_CATEGORY_LABELS: Record<DishCategory, string> = {
  staple: '主食',
  main: '主菜',
  side: '副菜',
  soup: '汁物',
  extra: 'その他',
}

/** 献立の枠の数（区分ごとに何品まで置けるか）。ステージで上書きできる */
export type MenuSlots = Record<DishCategory, number>

export const DEFAULT_SLOTS: MenuSlots = {
  staple: 1,
  main: 1,
  side: 2,
  soup: 1,
  extra: 1,
}

export const COOKING_METHODS = ['raw', 'boil', 'simmer', 'grill', 'saute', 'fry', 'steam', 'none'] as const
export type CookingMethod = (typeof COOKING_METHODS)[number]

export type Ingredient = {
  foodId: string
  grams: number
}

export type Dish = {
  id: string
  name: string
  category: DishCategory
  ingredients: Ingredient[]
  cookingMethod: CookingMethod
  /** 好き嫌いの判定に使うタグ（例：'vegetable', 'fried', 'fish'） */
  tags: string[]
  /** 値段を決めて上書きしたいとき。ない場合は材料から計算する */
  priceOverride?: number
}

export type Sex = 'male' | 'female'
/** 身体活動レベル：1=低い, 2=ふつう, 3=高い */
export type ActivityLevel = 1 | 2 | 3
export type Condition = 'pregnant-mid'

/** 摂取基準の目標の種類 */
export type NutrientTarget =
  | { kind: 'energy'; value: number }
  | { kind: 'atLeast'; value: number; basis: 'RDA' | 'AI' | 'DG' }
  | { kind: 'atMost'; value: number; basis: 'DG' | 'UL' }
  | { kind: 'energyRatio'; minPct: number; maxPct: number }

export type DriEntry = {
  id: string
  label: string
  ageMin: number
  ageMax: number
  sex: Sex
  activityLevel: ActivityLevel
  condition?: Condition
  /** 1日あたりの目標。評価しない栄養素は書かない */
  daily: Partial<Record<NutrientKey, NutrientTarget>>
  /** 出典（報告書の表の名前など） */
  source: string
  verified: boolean
}

export type Customer = {
  id: string
  name: string
  age: number
  sex: Sex
  activityLevel: ActivityLevel
  condition?: Condition
  driId: string
  allergens: Allergen[]
  /** 好き嫌いの判定に使うタグ（Dish.tags と同じ語） */
  likes: string[]
  dislikes: string[]
  /** 来店したときのセリフ */
  greeting: string
}

export type LearningObjective = {
  id: string
  title: string
}

export type Stage = {
  id: string
  order: number
  title: string
  customerIds: string[]
  availableDishIds: string[]
  /** 予算（円） */
  budget: number
  objectiveIds: string[]
  /** 評価する栄養素。ない場合は既定の11項目（葉酸以外） */
  scoredNutrients?: NutrientKey[]
  /** 区分ごとの枠の数。書いた区分だけ DEFAULT_SLOTS を上書きする */
  slots?: Partial<MenuSlots>
  hints: string[]
}

export type Tip = {
  id: string
  text: string
  objectiveIds: string[]
}

export type StageRecord = {
  bestScore: number
  stars: 0 | 1 | 2 | 3
  clearedAt: string
}

export type SaveData = {
  version: 1
  stages: Record<string, StageRecord>
  collectedTipIds: string[]
}

export type GameData = {
  foods: Food[]
  dishes: Dish[]
  dri: DriEntry[]
  customers: Customer[]
  stages: Stage[]
  tips: Tip[]
  objectives: LearningObjective[]
}
