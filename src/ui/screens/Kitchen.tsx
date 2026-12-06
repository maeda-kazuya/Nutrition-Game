import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core'
import { useState } from 'react'
import { canAddDish, stageSlots } from '@/domain/menu'
import { DISH_CATEGORIES, type Dish, type GameData } from '@/domain/types'
import type { GameAction, GameState } from '@/state/game'
import { menuDishes, scoreCustomer, type StageContext } from '@/state/session'
import { CustomerCard } from '../components/CustomerCard'
import { DishList } from '../components/DishList'
import { MenuTray, TRAY_DROP_ID } from '../components/MenuTray'
import { NutrientRadar } from '../components/NutrientRadar'

type Props = {
  data: GameData
  ctx: StageContext
  state: GameState
  dispatch: (a: GameAction) => void
  onServe: () => void
}

export function Kitchen({ data, ctx, state, dispatch, onServe }: Props) {
  const { stage } = ctx
  const slots = stageSlots(stage)
  const index = state.customerIndex
  const { customer, dri } = ctx.customers[index]
  const menuIds = state.menus[index] ?? []
  const menu = menuDishes(ctx, menuIds)
  const live = scoreCustomer(data, ctx, index, menuIds)
  const categories = DISH_CATEGORIES.filter((c) => slots[c] > 0 && ctx.dishes.some((d) => d.category === c))
  const emptyCustomers = ctx.customers.filter((_, i) => (state.menus[i] ?? []).length === 0)
  const multi = ctx.customers.length > 1

  const [dragging, setDragging] = useState<Dish | undefined>()
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
    useSensor(KeyboardSensor),
  )

  const disabledReason = (dish: Dish) => {
    const check = canAddDish(menu, dish, slots)
    if (check.ok) return undefined
    return check.reason === 'duplicate' ? '置いた' : '枠がいっぱい'
  }

  const onDragStart = (e: DragStartEvent) => {
    setDragging(ctx.dishes.find((d) => d.id === e.active.data.current?.dishId))
  }
  const onDragEnd = (e: DragEndEvent) => {
    setDragging(undefined)
    const dishId = e.active.data.current?.dishId
    if (e.over?.id === TRAY_DROP_ID && typeof dishId === 'string') dispatch({ type: 'add-dish', dishId })
  }

  return (
    <DndContext
      sensors={sensors}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDragCancel={() => setDragging(undefined)}
    >
      <main className="kitchen">
        <header className="screen-header kitchen-header">
          <button type="button" className="back-button" onClick={() => dispatch({ type: 'go-stage-select' })}>
            ← 営業日
          </button>
          <h1>
            {stage.order}日目：{stage.title}
          </h1>
        </header>

        {multi && (
          <div className="customer-tabs" role="tablist" aria-label="献立を作るお客さん">
            {ctx.customers.map(({ customer: c }, i) => (
              <button
                key={c.id}
                type="button"
                role="tab"
                aria-selected={i === index}
                className={`tab${i === index ? ' active' : ''}`}
                onClick={() => dispatch({ type: 'select-customer', index: i })}
              >
                {c.name}（{(state.menus[i] ?? []).length}品）
              </button>
            ))}
          </div>
        )}

        <div className="kitchen-grid">
          <div className="kitchen-side">
            <div className="area-customer">
              <CustomerCard customer={customer} dri={dri} budget={ctx.budget} />
            </div>
            <div className="area-tray">
              <MenuTray
                menu={menu}
                slots={slots}
                categories={categories}
                foods={data.foods}
                budget={ctx.budget}
                onRemove={(dishId) => dispatch({ type: 'remove-dish', dishId })}
              />
              <div className="notice" role="status" aria-live="polite">
                {state.notice}
              </div>
              <div className="serve-bar">
                <button type="button" className="serve-button" disabled={emptyCustomers.length > 0} onClick={onServe}>
                  {multi ? '全員に提供する' : '提供する'}
                </button>
                {emptyCustomers.length > 0 && (
                  <p className="serve-hint">
                    {multi
                      ? `${emptyCustomers.map((c) => c.customer.name).join('・')}さんの献立がまだです`
                      : '料理をトレーに置いてから提供しよう'}
                  </p>
                )}
              </div>
            </div>
            <div className="area-nutrients">
              <section className="live-nutrients" aria-label="いまの献立の栄養">
                <h2>栄養のバランス</h2>
                <NutrientRadar results={live.nutrients} table="collapsed" />
              </section>
              {stage.hints.length > 0 && (
                <details className="hints">
                  <summary>ヒントを見る</summary>
                  <ul>
                    {stage.hints.map((h) => (
                      <li key={h}>{h}</li>
                    ))}
                  </ul>
                </details>
              )}
            </div>
          </div>
          <div className="area-dishes">
            <DishList
              dishes={ctx.dishes}
              foods={data.foods}
              disabledReason={disabledReason}
              onAdd={(dishId) => dispatch({ type: 'add-dish', dishId })}
            />
          </div>
        </div>
      </main>
      <DragOverlay>{dragging ? <div className="drag-preview">{dragging.name}</div> : null}</DragOverlay>
    </DndContext>
  )
}
