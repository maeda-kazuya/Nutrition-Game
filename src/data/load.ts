import { z } from 'zod'
import type { GameData } from '../domain/types'
import { customerSchema, dishSchema, driSchema, foodSchema, objectiveSchema, stageSchema, tipSchema } from './schema'

/** JSON をそのまま受け取って、スキーマで確かめた GameData を返す。形がちがうときは例外を投げる */
export function parseGameData(raw: Record<keyof GameData, unknown>): GameData {
  return {
    foods: z.array(foodSchema).parse(raw.foods),
    dishes: z.array(dishSchema).parse(raw.dishes),
    dri: z.array(driSchema).parse(raw.dri),
    customers: z.array(customerSchema).parse(raw.customers),
    stages: z.array(stageSchema).parse(raw.stages),
    tips: z.array(tipSchema).parse(raw.tips),
    objectives: z.array(objectiveSchema).parse(raw.objectives),
  }
}
