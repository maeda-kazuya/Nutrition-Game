import type { GameData, SaveData } from '@/domain/types'
import { isStageUnlocked } from '@/state/game'
import { Stars } from '../components/Stars'

type Props = {
  data: GameData
  save: SaveData
  onStart: (stageId: string) => void
  onBack: () => void
}

export function StageSelect({ data, save, onStart, onBack }: Props) {
  const stages = [...data.stages].sort((a, b) => a.order - b.order)
  return (
    <main className="stage-select">
      <header className="screen-header">
        <button type="button" className="back-button" onClick={onBack}>
          ← タイトル
        </button>
        <h1>営業日をえらぶ</h1>
      </header>
      <ol className="stage-list">
        {stages.map((s) => {
          const unlocked = isStageUnlocked(data.stages, save, s.id)
          const record = save.stages[s.id]
          const names = s.customerIds.map((id) => data.customers.find((c) => c.id === id)?.name ?? id).join('・')
          return (
            <li key={s.id} className={`stage-item${unlocked ? '' : ' locked'}`}>
              <button
                type="button"
                className="stage-button"
                disabled={!unlocked}
                onClick={() => onStart(s.id)}
                data-testid={`stage-${s.id}`}
              >
                <span className="stage-order">{s.order}日目</span>
                <span className="stage-title">{s.title}</span>
                <span className="stage-customers">お客さん：{names}</span>
                <span className="stage-record">
                  {unlocked ? (
                    record ? (
                      <>
                        <Stars stars={record.stars} /> 最高 {record.bestScore}点
                      </>
                    ) : (
                      'まだ遊んでいない'
                    )
                  ) : (
                    '🔒 前の日に★1以上をとると開きます'
                  )}
                </span>
              </button>
            </li>
          )
        })}
      </ol>
    </main>
  )
}
