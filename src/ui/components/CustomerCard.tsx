import { ALLERGEN_LABELS, type Customer, type DriEntry } from '@/domain/types'
import { ACTIVITY_LABELS, SEX_LABELS, TAG_LABELS } from '../labels'

type Props = {
  customer: Customer
  dri: DriEntry
  budget: number
}

export function CustomerCard({ customer, dri, budget }: Props) {
  const energy = dri.daily.energy?.kind === 'energy' ? dri.daily.energy.value : undefined
  return (
    <section className="customer-card" aria-label={`お客さん：${customer.name}`}>
      <div className="customer-head">
        <div className="customer-avatar" aria-hidden="true">
          {customer.name.slice(0, 1)}
        </div>
        <div>
          <h2 className="customer-name">{customer.name}さん</h2>
          <p className="customer-meta">
            {customer.age}歳・{SEX_LABELS[customer.sex]}・身体活動レベル {ACTIVITY_LABELS[customer.activityLevel]}
            {customer.condition === 'pregnant-mid' && '・妊娠中期'}
          </p>
        </div>
      </div>
      <p className="customer-greeting">「{customer.greeting}」</p>
      <dl className="customer-facts">
        {energy !== undefined && (
          <>
            <dt>1日に必要なエネルギー</dt>
            <dd>
              {energy}kcal（1食で約{Math.round(energy / 3)}kcal）
            </dd>
          </>
        )}
        <dt>予算</dt>
        <dd>{budget}円</dd>
        {customer.likes.length > 0 && (
          <>
            <dt>好きなもの</dt>
            <dd>{customer.likes.map((t) => TAG_LABELS[t] ?? t).join('、')}</dd>
          </>
        )}
        {customer.dislikes.length > 0 && (
          <>
            <dt>苦手なもの</dt>
            <dd>{customer.dislikes.map((t) => TAG_LABELS[t] ?? t).join('、')}</dd>
          </>
        )}
        {customer.allergens.length > 0 && (
          <>
            <dt className="allergy">アレルギー</dt>
            <dd className="allergy">⚠ {customer.allergens.map((a) => ALLERGEN_LABELS[a]).join('、')}</dd>
          </>
        )}
      </dl>
    </section>
  )
}
