import { z } from 'zod'
import {
  ALLERGENS,
  COOKING_METHODS,
  DISH_CATEGORIES,
  NUTRIENT_KEYS,
  type Customer,
  type Dish,
  type DriEntry,
  type Food,
  type LearningObjective,
  type NutrientKey,
  type NutrientTarget,
  type Nutrients,
  type SaveData,
  type Stage,
  type Tip,
} from '../domain/types'

const id = z.string().regex(/^[a-z0-9-]+$/, 'id は英小文字・数字・ハイフンだけにする')
const nonNegative = z.number().finite().nonnegative()

const nutrientKey = z.enum(NUTRIENT_KEYS)
const allergen = z.enum(ALLERGENS)
const sex = z.enum(['male', 'female'])
const activityLevel = z.union([z.literal(1), z.literal(2), z.literal(3)])
const condition = z.enum(['pregnant-mid'])

const nutrients = z
  .object(Object.fromEntries(NUTRIENT_KEYS.map((k) => [k, nonNegative])) as Record<NutrientKey, typeof nonNegative>)
  .strict() satisfies z.ZodType<Nutrients>

export const foodSchema = z
  .object({
    id,
    mextCode: z.string().regex(/^\d{5}$/, '食品番号は5けたの数字'),
    mextName: z.string().min(1),
    name: z.string().min(1),
    foodGroup: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5), z.literal(6)]).nullable(),
    per100g: nutrients,
    allergens: z.array(allergen),
    pricePer100g: nonNegative,
    verified: z.boolean(),
  })
  .strict() satisfies z.ZodType<Food>

export const dishSchema = z
  .object({
    id,
    name: z.string().min(1),
    category: z.enum(DISH_CATEGORIES),
    ingredients: z.array(z.object({ foodId: id, grams: z.number().positive() }).strict()).min(1),
    cookingMethod: z.enum(COOKING_METHODS),
    tags: z.array(z.string()),
    priceOverride: nonNegative.optional(),
  })
  .strict() satisfies z.ZodType<Dish>

const nutrientTarget = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('energy'), value: z.number().positive() }).strict(),
  z.object({ kind: z.literal('atLeast'), value: z.number().positive(), basis: z.enum(['RDA', 'AI', 'DG']) }).strict(),
  z.object({ kind: z.literal('atMost'), value: z.number().positive(), basis: z.enum(['DG', 'UL']) }).strict(),
  z
    .object({ kind: z.literal('energyRatio'), minPct: z.number().min(0).max(100), maxPct: z.number().min(0).max(100) })
    .strict()
    .refine((t) => t.minPct <= t.maxPct, 'minPct は maxPct 以下にする'),
]) satisfies z.ZodType<NutrientTarget>

export const driSchema = z
  .object({
    id,
    label: z.string().min(1),
    ageMin: nonNegative,
    ageMax: nonNegative,
    sex,
    activityLevel,
    condition: condition.optional(),
    daily: z.partialRecord(nutrientKey, nutrientTarget),
    source: z.string().min(1),
    verified: z.boolean(),
  })
  .strict()
  .refine((d) => d.ageMin <= d.ageMax, 'ageMin は ageMax 以下にする') satisfies z.ZodType<DriEntry>

export const customerSchema = z
  .object({
    id,
    name: z.string().min(1),
    age: nonNegative,
    sex,
    activityLevel,
    condition: condition.optional(),
    driId: id,
    allergens: z.array(allergen),
    likes: z.array(z.string()),
    dislikes: z.array(z.string()),
    greeting: z.string().min(1),
  })
  .strict() satisfies z.ZodType<Customer>

export const objectiveSchema = z
  .object({ id: z.string().regex(/^LO\d+$/), title: z.string().min(1) })
  .strict() satisfies z.ZodType<LearningObjective>

export const stageSchema = z
  .object({
    id,
    order: z.number().int().positive(),
    title: z.string().min(1),
    customerIds: z.array(id).min(1),
    availableDishIds: z.array(id).min(1),
    budget: z.number().positive(),
    objectiveIds: z.array(z.string()).min(1),
    scoredNutrients: z.array(nutrientKey).optional(),
    slots: z.partialRecord(z.enum(DISH_CATEGORIES), z.number().int().min(0).max(4)).optional(),
    hints: z.array(z.string()),
  })
  .strict() satisfies z.ZodType<Stage>

export const tipSchema = z
  .object({ id, text: z.string().min(1), objectiveIds: z.array(z.string()).min(1) })
  .strict() satisfies z.ZodType<Tip>

export const saveDataSchema = z
  .object({
    version: z.literal(1),
    stages: z.record(
      z.string(),
      z
        .object({
          bestScore: z.number().min(0).max(100),
          stars: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]),
          clearedAt: z.string(),
        })
        .strict(),
    ),
    collectedTipIds: z.array(z.string()),
  })
  .strict() satisfies z.ZodType<SaveData>
