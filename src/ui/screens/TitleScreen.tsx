import type { GameData } from '@/domain/types'

type Props = { data: GameData; onStart: () => void }

export function TitleScreen({ data, onStart }: Props) {
  const unverified = data.foods.filter((f) => !f.verified).length + data.dri.filter((d) => !d.verified).length
  return (
    <main className="title-screen">
      <p className="subtitle">献立経営シミュレーション</p>
      <h1 className="title">まんぷく食堂</h1>
      <p className="lead">お客さんに合う、栄養バランスのいい一食を作ろう。</p>
      <button type="button" className="start-button" onClick={onStart}>
        はじめる
      </button>
      <p className="credit">
        出典：文部科学省「日本食品標準成分表（八訂）増補2023年」、厚生労働省「日本人の食事摂取基準（2025年版）」をもとに作成
      </p>

      {import.meta.env.DEV && (
        <aside className="dev-panel" aria-label="開発用の情報">
          <h2>開発用：読み込んだデータ</h2>
          <ul>
            <li>食品 {data.foods.length} 件</li>
            <li>料理 {data.dishes.length} 件</li>
            <li>摂取基準 {data.dri.length} 件</li>
            <li>お客さん {data.customers.length} 人</li>
            <li>ステージ {data.stages.length} 個</li>
            <li>豆知識 {data.tips.length} 件</li>
          </ul>
          {unverified > 0 && <p className="warning">⚠ 原本でまだ確かめていない値が {unverified} 件あります</p>}
        </aside>
      )}
    </main>
  )
}
