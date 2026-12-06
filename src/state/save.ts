import { saveDataSchema } from '@/data/schema'
import type { SaveData, StageRecord } from '@/domain/types'

export const SAVE_KEY = 'manpuku-shokudo/save'

export function emptySave(): SaveData {
  return { version: 1, stages: {}, collectedTipIds: [] }
}

/** localStorage から読む。こわれていたら最初からにする */
export function loadSave(storage: Pick<Storage, 'getItem'> | undefined = globalThis.localStorage): SaveData {
  try {
    const raw = storage?.getItem(SAVE_KEY)
    if (!raw) return emptySave()
    const parsed = saveDataSchema.safeParse(JSON.parse(raw))
    return parsed.success ? parsed.data : emptySave()
  } catch {
    return emptySave()
  }
}

export function writeSave(data: SaveData, storage: Pick<Storage, 'setItem'> | undefined = globalThis.localStorage) {
  try {
    storage?.setItem(SAVE_KEY, JSON.stringify(data))
  } catch {
    // 保存できなくても（プライベートモードなど）遊べるようにする
  }
}

/** ステージの結果を記録する。★0（クリアしていない）は記録しない。最高点より低ければ点と★は変えない */
export function recordResult(
  save: SaveData,
  stageId: string,
  result: Pick<StageRecord, 'bestScore' | 'stars'>,
  tipId: string | undefined,
  now: Date,
): SaveData {
  const prev = save.stages[stageId]
  const better = !prev || result.bestScore > prev.bestScore
  const stages =
    result.stars > 0 && better
      ? { ...save.stages, [stageId]: { ...result, clearedAt: now.toISOString() } }
      : save.stages
  const collectedTipIds =
    tipId && !save.collectedTipIds.includes(tipId) ? [...save.collectedTipIds, tipId] : save.collectedTipIds
  return { ...save, stages, collectedTipIds }
}
