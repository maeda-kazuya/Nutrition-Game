import { useDraggable } from '@dnd-kit/core'
import { useId, useState } from 'react'
import { dishAllergens } from '@/domain/allergens'
import { dishFoodGroups, dishPrice, sumDishNutrients } from '@/domain/nutrition'
import { ALLERGEN_LABELS, DISH_CATEGORY_LABELS, type Dish, type Food } from '@/domain/types'
import { formatAmount, yen } from '../labels'

type Props = {
  dish: Dish
  foods: Food[]
  /** 置けないときの理由（置けるときは undefined） */
  disabledReason?: string
  onAdd: (dishId: string) => void
}

export function DishCard({ dish, foods, disabledReason, onAdd }: Props) {
  const [open, setOpen] = useState(false)
  const detailsId = useId()
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `dish:${dish.id}`,
    data: { dishId: dish.id },
    disabled: disabledReason !== undefined,
  })
  const n = sumDishNutrients(dish, foods)
  const allergens = dishAllergens(dish, foods)
  const byId = new Map(foods.map((f) => [f.id, f]))

  return (
    <li
      ref={setNodeRef}
      className={`dish-card category-${dish.category}${isDragging ? ' dragging' : ''}${disabledReason ? ' disabled' : ''}`}
      data-testid={`dish-${dish.id}`}
    >
      <div className="dish-main" {...listeners} {...attributes} role="presentation" tabIndex={-1}>
        <span className="dish-category">{DISH_CATEGORY_LABELS[dish.category]}</span>
        <span className="dish-name">{dish.name}</span>
        <span className="dish-price">{yen(dishPrice(dish, foods))}</span>
      </div>
      <div className="dish-actions">
        <button
          type="button"
          className="add-button"
          onClick={() => onAdd(dish.id)}
          disabled={disabledReason !== undefined}
          aria-label={`${dish.name}をトレーに置く`}
        >
          {disabledReason ?? '＋ 置く'}
        </button>
        <button
          type="button"
          className="detail-button"
          aria-expanded={open}
          aria-controls={detailsId}
          onClick={() => setOpen((o) => !o)}
          aria-label={open ? '材料をとじる' : '材料を見る'}
        >
          {open ? 'とじる' : '材料'}
        </button>
      </div>
      {open && (
        <div className="dish-details" id={detailsId}>
          <p>
            <strong>材料：</strong>
            {dish.ingredients.map((ing) => `${byId.get(ing.foodId)?.name ?? ing.foodId} ${ing.grams}g`).join('、')}
          </p>
          <p>
            <strong>アレルゲン（特定原材料）：</strong>
            {allergens.length > 0 ? allergens.map((a) => ALLERGEN_LABELS[a]).join('、') : 'なし'}
          </p>
          <p>
            <strong>食品群：</strong>
            {dishFoodGroups(dish, foods)
              .map((g) => `${g}群`)
              .join('・') || 'なし'}
          </p>
          <p>
            {formatAmount('energy', n.energy)}・たんぱく質 {formatAmount('protein', n.protein)}・食塩{' '}
            {formatAmount('salt', n.salt)}
          </p>
        </div>
      )}
    </li>
  )
}
