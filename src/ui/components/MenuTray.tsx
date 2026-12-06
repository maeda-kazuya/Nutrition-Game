import { useDroppable } from '@dnd-kit/core'
import { dishPrice } from '@/domain/nutrition'
import {
  DISH_CATEGORIES,
  DISH_CATEGORY_LABELS,
  type Dish,
  type DishCategory,
  type Food,
  type MenuSlots,
} from '@/domain/types'
import { yen } from '../labels'

type Props = {
  menu: Dish[]
  slots: MenuSlots
  /** 枠を出す区分（ステージに料理がある区分だけ） */
  categories: DishCategory[]
  foods: Food[]
  budget: number
  onRemove: (dishId: string) => void
}

export const TRAY_DROP_ID = 'menu-tray'

export function MenuTray({ menu, slots, categories, foods, budget, onRemove }: Props) {
  const { setNodeRef, isOver } = useDroppable({ id: TRAY_DROP_ID })
  const price = menu.reduce((s, d) => s + dishPrice(d, foods), 0)
  const over = price > budget

  return (
    <section
      ref={setNodeRef}
      className={`menu-tray${isOver ? ' over' : ''}`}
      aria-label="トレー（献立）"
      data-testid="menu-tray"
    >
      <h2 className="tray-title">トレー</h2>
      <ul className="tray-slots">
        {DISH_CATEGORIES.filter((c) => categories.includes(c)).flatMap((c) => {
          const placed = menu.filter((d) => d.category === c)
          return Array.from({ length: slots[c] }, (_, i) => {
            const dish = placed[i]
            return (
              <li key={`${c}-${i}`} className={`tray-slot category-${c}${dish ? ' filled' : ''}`}>
                <span className="slot-label">{DISH_CATEGORY_LABELS[c]}</span>
                {dish ? (
                  <>
                    <span className="slot-dish">{dish.name}</span>
                    <span className="slot-price">{yen(dishPrice(dish, foods))}</span>
                    <button
                      type="button"
                      className="remove-button"
                      onClick={() => onRemove(dish.id)}
                      aria-label={`${dish.name}を外す`}
                    >
                      ×
                    </button>
                  </>
                ) : (
                  <span className="slot-empty">あいています</span>
                )}
              </li>
            )
          })
        })}
      </ul>
      <p className={`tray-price${over ? ' over-budget' : ''}`} data-testid="tray-price">
        合計 {yen(price)} ／ 予算 {yen(budget)}
        {over && <strong>（予算オーバー）</strong>}
      </p>
    </section>
  )
}
