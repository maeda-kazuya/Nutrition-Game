import { describe, expect, it } from 'vitest'
import { gameData } from '@/data'
import { createReducer, initialState, isStageUnlocked } from '@/state/game'
import { SAVE_KEY, emptySave, loadSave, recordResult } from '@/state/save'
import { pickTip, scoreStage, stageContext } from '@/state/session'

const reducer = createReducer(gameData)
const now = new Date('2026-12-06T00:00:00Z')

describe('ゲームの状態', () => {
  it('ステージを始めると、お客さんの数だけ空の献立ができる', () => {
    const s = reducer(initialState(), { type: 'start-stage', stageId: 'stage-09' })
    expect(s.screen).toBe('kitchen')
    expect(s.menus).toEqual([[], [], []])
  })

  it('枠がいっぱいの区分や、同じ料理は置けず、メッセージが出る', () => {
    let s = reducer(initialState(), { type: 'start-stage', stageId: 'stage-01' })
    s = reducer(s, { type: 'add-dish', dishId: 'rice' })
    s = reducer(s, { type: 'add-dish', dishId: 'rice' })
    expect(s.menus[0]).toEqual(['rice'])
    expect(s.notice).toMatch(/もうトレー/)
    s = reducer(s, { type: 'add-dish', dishId: 'toast' })
    expect(s.menus[0]).toEqual(['rice'])
    expect(s.notice).toMatch(/枠/)
    s = reducer(s, { type: 'remove-dish', dishId: 'rice' })
    expect(s.menus[0]).toEqual([])
  })

  it('ステージにない料理は置けない', () => {
    let s = reducer(initialState(), { type: 'start-stage', stageId: 'stage-01' })
    s = reducer(s, { type: 'add-dish', dishId: 'karaage' })
    expect(s.menus[0]).toEqual([])
  })

  it('お客さんを切りかえると、その人の献立に置く', () => {
    let s = reducer(initialState(), { type: 'start-stage', stageId: 'stage-09' })
    s = reducer(s, { type: 'select-customer', index: 2 })
    s = reducer(s, { type: 'add-dish', dishId: 'rice-small' })
    expect(s.menus).toEqual([[], [], ['rice-small']])
  })

  it('前のステージで★1以上をとると、次のステージが開く', () => {
    const save = emptySave()
    expect(isStageUnlocked(gameData.stages, save, 'stage-01')).toBe(true)
    expect(isStageUnlocked(gameData.stages, save, 'stage-02')).toBe(false)
    const cleared = recordResult(save, 'stage-01', { bestScore: 70, stars: 1 }, undefined, now)
    expect(isStageUnlocked(gameData.stages, cleared, 'stage-02')).toBe(true)
  })
})

describe('保存', () => {
  it('最高点だけを残し、★0は記録しない。豆知識は重ならない', () => {
    let save = recordResult(emptySave(), 's', { bestScore: 50, stars: 0 }, undefined, now)
    expect(save.stages).toEqual({})
    save = recordResult(save, 's', { bestScore: 80, stars: 2 }, 'tip-a', now)
    save = recordResult(save, 's', { bestScore: 70, stars: 1 }, 'tip-a', now)
    expect(save.stages.s).toMatchObject({ bestScore: 80, stars: 2 })
    expect(save.collectedTipIds).toEqual(['tip-a'])
  })

  it('こわれたデータや、形のちがうデータは読みこまない', () => {
    const storage = (value: string | null) => ({ getItem: (k: string) => (k === SAVE_KEY ? value : null) })
    expect(loadSave(storage('{broken'))).toEqual(emptySave())
    expect(loadSave(storage(JSON.stringify({ version: 2 })))).toEqual(emptySave())
    const ok = { version: 1, stages: {}, collectedTipIds: ['x'] }
    expect(loadSave(storage(JSON.stringify(ok)))).toEqual(ok)
  })
})

describe('ステージの結果', () => {
  it('ステージ1の一汁三菜は★2', () => {
    const ctx = stageContext(
      gameData,
      gameData.stages.find((s) => s.id === 'stage-01')!,
    )
    const r = scoreStage(gameData, ctx, [['rice', 'grilled-salmon', 'spinach-ohitashi', 'tofu-miso-soup']])
    expect(r.stars).toBe(2)
  })

  it('豆知識は、ステージの学習目標に合う、まだ持っていないものを選ぶ', () => {
    const stage = gameData.stages[0]
    const first = pickTip(gameData.tips, stage, emptySave())!
    expect(first.objectiveIds.some((o) => stage.objectiveIds.includes(o))).toBe(true)
    const second = pickTip(gameData.tips, stage, { ...emptySave(), collectedTipIds: [first.id] })
    expect(second?.id).not.toBe(first.id)
  })
})
