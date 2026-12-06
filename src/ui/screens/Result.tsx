import { allergenSources } from '@/domain/allergens'
import { stageSlots } from '@/domain/menu'
import { SCORE_MAX, suggestDish, weakestNutrients, type MenuScore, type NutrientResult } from '@/domain/scoring'
import { ALLERGEN_LABELS, DISH_CATEGORY_LABELS, type GameData, type Tip } from '@/domain/types'
import { isStageUnlocked, type GameState } from '@/state/game'
import { scoreInput, scoreStage, type StageContext } from '@/state/session'
import { NutrientRadar } from '../components/NutrientRadar'
import { Stars } from '../components/Stars'
import { NUTRIENT_SHORT, yen } from '../labels'

type Props = {
  data: GameData
  ctx: StageContext
  state: GameState
  onRetry: () => void
  onStageSelect: () => void
  onNext?: () => void
}

function nutrientMessage(n: NutrientResult): string {
  const pct = Math.round(n.ratio * 100)
  if (n.status === 'high') {
    const extra = n.key === 'salt' ? '。汁物や、しょうゆ・みその多い料理を見直そう' : ''
    return `${NUTRIENT_SHORT[n.key]}が多すぎます（目標の${pct}%）${extra}`
  }
  return `${NUTRIENT_SHORT[n.key]}が足りません（目標の${pct}%）`
}

function Breakdown({ score }: { score: MenuScore }) {
  const rows = [
    { label: '栄養', value: score.nutrition, max: SCORE_MAX.nutrition },
    { label: '献立の形', value: score.structure.score, max: SCORE_MAX.structure },
    { label: '満足度', value: score.satisfaction.score, max: SCORE_MAX.satisfaction },
    { label: 'コスト', value: score.cost.score, max: SCORE_MAX.cost },
  ]
  return (
    <dl className="breakdown">
      {rows.map((r) => (
        <div key={r.label} className="breakdown-row">
          <dt>{r.label}</dt>
          <dd>
            <span className="bar" aria-hidden="true">
              <span className="bar-fill" style={{ width: `${(r.value / r.max) * 100}%` }} />
            </span>
            <span className="bar-value">
              {r.value.toFixed(1).replace(/\.0$/, '')} / {r.max}点
            </span>
          </dd>
        </div>
      ))}
    </dl>
  )
}

export function Result({ data, ctx, state, onRetry, onStageSelect, onNext }: Props) {
  const stageScore = scoreStage(data, ctx, state.menus)
  const tip: Tip | undefined = data.tips.find((t) => t.id === state.lastTipId)
  const slots = stageSlots(ctx.stage)
  const nextStage = [...data.stages].sort((a, b) => a.order - b.order).find((s) => s.order > ctx.stage.order)
  const canGoNext = nextStage && isStageUnlocked(data.stages, state.save, nextStage.id)

  return (
    <main className="result">
      <header className="result-header">
        <p className="result-stage">
          {ctx.stage.order}日目：{ctx.stage.title}
        </p>
        {stageScore.failed ? (
          <h1 className="result-title failed">アレルギーの料理を出してしまった…</h1>
        ) : (
          <h1 className="result-title">{stageScore.stars > 0 ? 'ごちそうさま！' : 'もう少し！'}</h1>
        )}
        <Stars stars={stageScore.stars} size="large" />
        <p className="result-total" data-testid="result-total">
          <span className="total-number">{stageScore.total}</span>点
        </p>
        <p className="result-rule">★1：60点 ／ ★2：75点 ／ ★3：90点</p>
      </header>

      {stageScore.perCustomer.map((score, i) => {
        const { customer } = ctx.customers[i]
        const input = scoreInput(data, ctx, i, state.menus[i] ?? [])
        const weak = weakestNutrients(score)
        const missing = (['staple', 'main', 'side', 'soup'] as const).filter((c) => !score.structure.has[c])
        const suggestion = score.failed ? undefined : suggestDish(input, ctx.dishes, slots)
        return (
          <section key={customer.id} className="result-customer" aria-label={`${customer.name}さんの結果`}>
            <h2>
              {customer.name}さん：{score.total}点
            </h2>
            <p className="served-menu">{input.dishes.map((d) => d.name).join('・')}</p>

            {score.failed ? (
              <div className="allergy-alert" role="alert">
                {score.allergenViolations.map((v) => (
                  <p key={v.dish.id}>
                    「{v.dish.name}」には
                    {v.allergens
                      .map((a) => {
                        const src = allergenSources(v.dish, data.foods, a).map((f) => f.name)
                        return `${ALLERGEN_LABELS[a]}（${src.join('、')}）`
                      })
                      .join('、')}
                    が入っています。
                  </p>
                ))}
                <p>
                  {customer.name}さんは{customer.allergens.map((a) => ALLERGEN_LABELS[a]).join('・')}
                  のアレルギーがあります。料理の材料を「材料を見る」で確かめよう。
                </p>
              </div>
            ) : (
              <>
                <Breakdown score={score} />
                <ul className="feedback">
                  {weak.map((n) => (
                    <li key={n.key}>{nutrientMessage(n)}</li>
                  ))}
                  {missing.length > 0 && <li>{missing.map((c) => DISH_CATEGORY_LABELS[c]).join('・')}がありません</li>}
                  {score.cost.price > score.cost.budget && (
                    <li>
                      予算を{yen(score.cost.price - score.cost.budget)}こえました（{yen(score.cost.price)}）
                    </li>
                  )}
                  {score.satisfaction.disliked.length > 0 && (
                    <li>苦手な料理がありました：{score.satisfaction.disliked.map((d) => d.name).join('、')}</li>
                  )}
                  {suggestion && (
                    <li className="suggestion">
                      ヒント：「{suggestion.dish.name}」を足すと {suggestion.score.total}点になります
                    </li>
                  )}
                </ul>
              </>
            )}
            <details className="result-nutrients">
              <summary>栄養のくわしい結果</summary>
              <NutrientRadar results={score.nutrients} />
            </details>
          </section>
        )
      })}

      {tip && stageScore.stars > 0 && (
        <aside className="tip-card" aria-label="豆知識">
          <h2>豆知識カードを手に入れた！</h2>
          <p>{tip.text}</p>
        </aside>
      )}

      <div className="result-actions">
        <button type="button" className="secondary-button" onClick={onRetry}>
          献立を作り直す
        </button>
        <button type="button" className="secondary-button" onClick={onStageSelect}>
          営業日をえらぶ
        </button>
        {onNext && canGoNext && (
          <button type="button" className="start-button" onClick={onNext}>
            次の日へ
          </button>
        )}
      </div>
    </main>
  )
}
