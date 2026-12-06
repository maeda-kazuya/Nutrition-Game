import { useState } from 'react'
import { DISH_CATEGORIES, DISH_CATEGORY_LABELS, type Dish, type DishCategory, type Food } from '@/domain/types'
import { DishCard } from './DishCard'

type Props = {
  dishes: Dish[]
  foods: Food[]
  disabledReason: (dish: Dish) => string | undefined
  onAdd: (dishId: string) => void
}

type Filter = DishCategory | 'all'

export function DishList({ dishes, foods, disabledReason, onAdd }: Props) {
  const [filter, setFilter] = useState<Filter>('all')
  const categories = DISH_CATEGORIES.filter((c) => dishes.some((d) => d.category === c))
  const shown = filter === 'all' ? dishes : dishes.filter((d) => d.category === filter)

  return (
    <section className="dish-list" aria-label="料理の一覧">
      <div className="category-tabs" role="group" aria-label="区分でしぼりこむ">
        {(['all', ...categories] as Filter[]).map((c) => (
          <button
            key={c}
            type="button"
            className={`tab${filter === c ? ' active' : ''}`}
            aria-pressed={filter === c}
            onClick={() => setFilter(c)}
          >
            {c === 'all' ? 'すべて' : DISH_CATEGORY_LABELS[c]}
          </button>
        ))}
      </div>
      <p className="hint-text">料理をトレーへドラッグするか、「＋ 置く」をおしてね</p>
      <ul className="dish-grid">
        {shown.map((d) => (
          <DishCard key={d.id} dish={d} foods={foods} disabledReason={disabledReason(d)} onAdd={onAdd} />
        ))}
      </ul>
    </section>
  )
}
