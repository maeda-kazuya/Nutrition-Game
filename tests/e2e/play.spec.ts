import { expect, test, type Page } from '@playwright/test'

const SAVE_KEY = 'manpuku-shokudo/save'

async function addDish(page: Page, dishId: string) {
  await page
    .getByTestId(`dish-${dishId}`)
    .getByRole('button', { name: /トレーに置く/ })
    .click()
}

test('ステージ1を遊んで、結果が保存される', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'はじめる' }).click()
  await expect(page.getByRole('heading', { name: '営業日をえらぶ' })).toBeVisible()
  // 2日目は、まだ開いていない
  await expect(page.getByTestId('stage-stage-02')).toBeDisabled()

  await page.getByTestId('stage-stage-01').click()
  await expect(page.getByRole('heading', { name: 'はるかさん' })).toBeVisible()
  await expect(page.getByRole('button', { name: '提供する' })).toBeDisabled()

  for (const id of ['rice', 'grilled-salmon', 'spinach-ohitashi', 'tofu-miso-soup']) await addDish(page, id)

  const tray = page.getByTestId('menu-tray')
  await expect(tray.getByText('ごはん', { exact: true })).toBeVisible()
  // 主食の枠は1つだけなので、トーストは置けない
  await expect(page.getByTestId('dish-toast').getByRole('button', { name: /トレーに置く/ })).toBeDisabled()

  // 置いた料理は外せる
  await tray.getByRole('button', { name: 'ほうれんそうのおひたしを外す' }).click()
  await expect(tray.getByText('ほうれんそうのおひたし')).toHaveCount(0)
  await addDish(page, 'spinach-ohitashi')
  await addDish(page, 'tomato-salad')

  await page.getByRole('button', { name: '提供する' }).click()
  await expect(page.getByTestId('result-total')).toContainText('点')
  const total = Number((await page.getByTestId('result-total').innerText()).replace(/[^\d.]/g, ''))
  expect(total).toBeGreaterThanOrEqual(75)
  await expect(page.getByRole('heading', { name: '豆知識カードを手に入れた！' })).toBeVisible()

  // 再読み込みしても、進み具合が残っている
  await page.reload()
  await page.getByRole('button', { name: 'はじめる' }).click()
  await expect(page.getByTestId('stage-stage-01')).toContainText(`最高 ${total}点`)
  await expect(page.getByTestId('stage-stage-02')).toBeEnabled()
})

test('料理をドラッグしてトレーに置ける', async ({ page, isMobile }) => {
  test.skip(isMobile, 'タッチのドラッグはマウスの操作で再現しにくいので、パソコンの画面だけで確かめる')
  await page.goto('/')
  await page.getByRole('button', { name: 'はじめる' }).click()
  await page.getByTestId('stage-stage-01').click()

  const source = page.getByTestId('dish-rice').locator('.dish-main')
  const target = page.getByTestId('menu-tray')
  const from = (await source.boundingBox())!
  const to = (await target.boundingBox())!
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2)
  await page.mouse.down()
  await page.mouse.move(from.x + from.width / 2 + 20, from.y + from.height / 2, { steps: 5 })
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 10 })
  await page.mouse.up()

  await expect(target.getByText('ごはん', { exact: true })).toBeVisible()
})

test('アレルゲンの入った料理を出すと失敗し、理由が出る', async ({ page }) => {
  // ステージ5（卵アレルギーのゆいちゃん）まで開いた状態にする
  const record = { bestScore: 80, stars: 2, clearedAt: '2026-01-01T00:00:00.000Z' }
  await page.addInitScript(
    ([key, value]) => localStorage.setItem(key, value),
    [
      SAVE_KEY,
      JSON.stringify({
        version: 1,
        stages: { 'stage-01': record, 'stage-02': record, 'stage-03': record, 'stage-04': record },
        collectedTipIds: [],
      }),
    ],
  )
  await page.goto('/')
  await page.getByRole('button', { name: 'はじめる' }).click()
  await page.getByTestId('stage-stage-05').click()
  await expect(page.getByText('⚠ 卵')).toBeVisible()

  // 材料を見ると、卵が入っていることが分かる
  await page.getByTestId('dish-tamagoyaki').getByRole('button', { name: '材料を見る' }).click()
  await expect(page.getByTestId('dish-tamagoyaki')).toContainText(/アレルゲン（特定原材料）：.*卵/)

  for (const id of ['rice-small', 'tamagoyaki', 'cabbage-salad']) await addDish(page, id)
  await page.getByRole('button', { name: '提供する' }).click()

  await expect(page.getByRole('heading', { name: 'アレルギーの料理を出してしまった…' })).toBeVisible()
  await expect(page.getByRole('alert')).toContainText('「卵焼き」には卵')
  await expect(page.getByTestId('result-total')).toContainText('0')
})
