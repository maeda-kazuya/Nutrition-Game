import { canAddDish, stageSlots } from '@/domain/menu'
import type { GameData, SaveData, Stage } from '@/domain/types'
import { emptySave } from './save'

export type Screen = 'title' | 'stage-select' | 'kitchen' | 'result'

export type GameState = {
  screen: Screen
  stageId?: string
  /** お客さんごとの献立（料理の id）。stage.customerIds と同じ順 */
  menus: string[][]
  /** いま献立を作っているお客さん */
  customerIndex: number
  save: SaveData
  /** 最後に出した結果でもらった豆知識 */
  lastTipId?: string
  /** 料理を置けなかったときのメッセージ */
  notice?: string
}

export type GameAction =
  | { type: 'go-stage-select' }
  | { type: 'go-title' }
  | { type: 'start-stage'; stageId: string }
  | { type: 'select-customer'; index: number }
  | { type: 'add-dish'; dishId: string }
  | { type: 'remove-dish'; dishId: string }
  | { type: 'clear-menu' }
  | { type: 'serve'; save: SaveData; tipId?: string }
  | { type: 'retry' }
  | { type: 'dismiss-notice' }

export function initialState(save: SaveData = emptySave()): GameState {
  return { screen: 'title', menus: [], customerIndex: 0, save }
}

/** ステージが開いているか。最初のステージと、前のステージで★1以上をとったステージ */
export function isStageUnlocked(stages: Stage[], save: SaveData, stageId: string): boolean {
  const sorted = [...stages].sort((a, b) => a.order - b.order)
  const i = sorted.findIndex((s) => s.id === stageId)
  if (i <= 0) return i === 0
  return (save.stages[sorted[i - 1].id]?.stars ?? 0) >= 1
}

export function createReducer(data: GameData) {
  const stageById = new Map(data.stages.map((s) => [s.id, s]))
  const dishById = new Map(data.dishes.map((d) => [d.id, d]))

  return function reducer(state: GameState, action: GameAction): GameState {
    switch (action.type) {
      case 'go-title':
        return { ...state, screen: 'title', notice: undefined }
      case 'go-stage-select':
        return { ...state, screen: 'stage-select', notice: undefined }
      case 'start-stage': {
        const stage = stageById.get(action.stageId)
        if (!stage) return state
        return {
          ...state,
          screen: 'kitchen',
          stageId: stage.id,
          menus: stage.customerIds.map(() => []),
          customerIndex: 0,
          notice: undefined,
        }
      }
      case 'select-customer':
        return { ...state, customerIndex: action.index, notice: undefined }
      case 'add-dish': {
        const stage = state.stageId ? stageById.get(state.stageId) : undefined
        const dish = dishById.get(action.dishId)
        if (!stage || !dish || !stage.availableDishIds.includes(dish.id)) return state
        const current = state.menus[state.customerIndex] ?? []
        const check = canAddDish(
          current.map((id) => dishById.get(id)!),
          dish,
          stageSlots(stage),
        )
        if (!check.ok) {
          const notice =
            check.reason === 'duplicate'
              ? `「${dish.name}」はもうトレーにあります`
              : `この区分の枠はいっぱいです。トレーの料理を外してから置いてね`
          return { ...state, notice }
        }
        return {
          ...state,
          menus: replaceAt(state.menus, state.customerIndex, [...current, dish.id]),
          notice: undefined,
        }
      }
      case 'remove-dish': {
        const current = state.menus[state.customerIndex] ?? []
        return {
          ...state,
          menus: replaceAt(
            state.menus,
            state.customerIndex,
            current.filter((id) => id !== action.dishId),
          ),
          notice: undefined,
        }
      }
      case 'clear-menu':
        return { ...state, menus: replaceAt(state.menus, state.customerIndex, []), notice: undefined }
      case 'serve':
        return { ...state, screen: 'result', save: action.save, lastTipId: action.tipId, notice: undefined }
      case 'retry':
        return { ...state, screen: 'kitchen', customerIndex: 0, notice: undefined }
      case 'dismiss-notice':
        return { ...state, notice: undefined }
    }
  }
}

function replaceAt<T>(items: T[], index: number, value: T): T[] {
  return items.map((x, i) => (i === index ? value : x))
}
