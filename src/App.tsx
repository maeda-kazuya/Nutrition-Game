import { gameData } from '@/data'

function App() {
  const unverified = gameData.foods.filter((f) => !f.verified).length + gameData.dri.filter((d) => !d.verified).length

  return (
    <main className="title-screen">
      <p className="subtitle">献立経営シミュレーション</p>
      <h1 className="title">まんぷく食堂</h1>
      <p className="lead">お客さんに合う、栄養バランスのいい一食を作ろう。</p>
      <button type="button" className="start-button" disabled title="第5週以降に作ります">
        はじめる
      </button>

      {import.meta.env.DEV && (
        <aside className="dev-panel" aria-label="開発用の情報">
          <h2>開発用：読み込んだデータ</h2>
          <ul>
            <li>食品 {gameData.foods.length} 件</li>
            <li>料理 {gameData.dishes.length} 件</li>
            <li>摂取基準 {gameData.dri.length} 件</li>
            <li>お客さん {gameData.customers.length} 人</li>
            <li>ステージ {gameData.stages.length} 個</li>
            <li>豆知識 {gameData.tips.length} 件</li>
          </ul>
          {unverified > 0 && <p className="warning">⚠ 原本でまだ確かめていない値が {unverified} 件あります</p>}
        </aside>
      )}
    </main>
  )
}

export default App
