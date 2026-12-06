import type { NutrientResult } from '@/domain/scoring'
import { NUTRIENT_SHORT, STATUS_LABELS, formatAmount, formatTarget } from '../labels'

/** グラフの外周が目標の何倍か */
const MAX_RATIO = 1.6
const SIZE = 360
const CENTER = SIZE / 2
const RADIUS = 110

type Props = {
  results: NutrientResult[]
  /** 数値の表の出し方。collapsed は「数値で見る」をおすと開く */
  table?: 'open' | 'collapsed' | 'none'
}

function point(i: number, n: number, r: number): [number, number] {
  const angle = -Math.PI / 2 + (2 * Math.PI * i) / n
  return [CENTER + r * Math.cos(angle), CENTER + r * Math.sin(angle)]
}

const radiusOf = (ratio: number) => (Math.min(ratio, MAX_RATIO) / MAX_RATIO) * RADIUS

/**
 * 栄養のレーダーチャート。太い円が「目標どおり（100%）」。
 * 色だけに頼らないよう、点の形（◎▼▲）と表でも状態を伝える
 */
export function NutrientRadar({ results, table = 'open' }: Props) {
  const n = results.length
  const polygon = results.map((r, i) => point(i, n, radiusOf(r.ratio)).join(',')).join(' ')
  const summary = results
    .map((r) => `${NUTRIENT_SHORT[r.key]} ${Math.round(r.ratio * 100)}%（${STATUS_LABELS[r.status].text}）`)
    .join('、')

  const tableEl = (
    <table className="nutrient-table">
      <thead>
        <tr>
          <th scope="col">栄養素</th>
          <th scope="col">献立</th>
          <th scope="col">1食の目標</th>
          <th scope="col">
            <span className="visually-hidden">状態</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {results.map((r) => (
          <tr key={r.key} className={`status-${r.status}`}>
            <th scope="row">{NUTRIENT_SHORT[r.key]}</th>
            <td>{formatAmount(r.key, r.value)}</td>
            <td>{formatTarget(r.key, r.target)}</td>
            <td>
              {STATUS_LABELS[r.status].mark} {STATUS_LABELS[r.status].text}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )

  return (
    <figure className="radar">
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} role="img" aria-label={`栄養のバランス：${summary}`}>
        {[0.5, 1.5].map((g) => (
          <circle key={g} cx={CENTER} cy={CENTER} r={radiusOf(g)} className="radar-grid" />
        ))}
        <circle cx={CENTER} cy={CENTER} r={radiusOf(1)} className="radar-target" />
        {results.map((r, i) => {
          const [x, y] = point(i, n, RADIUS)
          return <line key={r.key} x1={CENTER} y1={CENTER} x2={x} y2={y} className="radar-axis" />
        })}
        <polygon points={polygon} className="radar-shape" />
        {results.map((r, i) => {
          const [x, y] = point(i, n, radiusOf(r.ratio))
          return (
            <text
              key={r.key}
              x={x}
              y={y}
              className={`radar-dot status-${r.status}`}
              textAnchor="middle"
              dominantBaseline="central"
            >
              {STATUS_LABELS[r.status].mark}
            </text>
          )
        })}
        {results.map((r, i) => {
          const [x, y] = point(i, n, RADIUS + 26)
          const anchor = Math.abs(x - CENTER) < 8 ? 'middle' : x > CENTER ? 'start' : 'end'
          return (
            <text key={r.key} x={x} y={y} className="radar-label" textAnchor={anchor} dominantBaseline="central">
              {NUTRIENT_SHORT[r.key]}
            </text>
          )
        })}
      </svg>
      <figcaption className="radar-legend">
        <span className="legend-target">太い円＝1食の目標</span>
        <span className="status-ok">◎ ちょうどよい</span>
        <span className="status-low">▼ 足りない</span>
        <span className="status-high">▲ 多すぎ</span>
      </figcaption>
      {table === 'open' && tableEl}
      {table === 'collapsed' && (
        <details className="nutrient-details">
          <summary>数値で見る</summary>
          {tableEl}
        </details>
      )}
    </figure>
  )
}
