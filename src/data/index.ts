import customers from './customers.json'
import dishes from './dishes.json'
import dri from './dri.json'
import foods from './foods.json'
import objectives from './objectives.json'
import stages from './stages.json'
import tips from './tips.json'
import { parseGameData } from './load'

export const rawGameData = { foods, dishes, dri, customers, stages, tips, objectives }

/** アプリ全体で使う、スキーマで確かめたデータ */
export const gameData = parseGameData(rawGameData)
