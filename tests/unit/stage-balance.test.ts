import { describe, expect, it } from 'vitest'
import { gameData } from '@/data'
import { budgetPerCustomer, stageSlots } from '@/domain/menu'
import { scoreMenu } from '@/domain/scoring'
import { enumerateMenus } from '../helpers/enumerate'

// 本物のデータとスコア式で、どのステージのどのお客さんにも、予算内で★3になる献立があることを確かめる
describe('ステージのバランス', () => {
  const { stages, dishes, customers, dri, foods } = gameData
  for (const stage of stages) {
    for (const customerId of stage.customerIds) {
      it(`${stage.id}：${customerId} に★3の献立がある`, () => {
        const customer = customers.find((c) => c.id === customerId)!
        const entry = dri.find((d) => d.id === customer.driId)!
        const available = dishes.filter((d) => stage.availableDishIds.includes(d.id))
        let best = 0
        for (const menu of enumerateMenus(available, stageSlots(stage))) {
          const r = scoreMenu({
            dishes: menu,
            customer,
            dri: entry,
            foods,
            budget: budgetPerCustomer(stage),
            scoredNutrients: stage.scoredNutrients,
          })
          if (r.total > best) best = r.total
          if (r.stars === 3) return
        }
        expect.fail(`★3の献立がない（最高 ${best} 点）`)
      })
    }
  }
})
