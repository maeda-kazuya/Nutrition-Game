# まんぷく食堂（仮）

調理や栄養学を学び始めた高校生向けの、献立経営シミュレーションゲームです。
お客さんに合う一食分の献立を作り、栄養バランス・満足度・コストで評価されます。
家庭科の授業や自習の補助教材として、Webブラウザで遊べます。

**遊ぶ：https://maeda-kazuya.github.io/Nutrition-Game/**（インストール・ログインは不要）

> いまは試作版です。データや遊び方は変わることがあります。

> 成分値は文部科学省「日本食品標準成分表（八訂）増補2023年」、摂取基準は厚生労働省「日本人の食事摂取基準（2025年版）」をもとにしています。くわしくは [docs/data-sources.md](docs/data-sources.md)。

## 始め方

Node.js 22 以上が必要です。

```bash
npm install
```

```bash
npm run dev
```

## コマンド

| コマンド                | 内容                                                                                   |
| ----------------------- | -------------------------------------------------------------------------------------- |
| `npm run dev`           | 開発サーバーを起動する                                                                 |
| `npm run build`         | 型チェックをして、`dist/` に本番用のファイルを作る                                     |
| `npm run preview`       | ビルドしたものを確かめる                                                               |
| `npm test`              | 単体テスト（Vitest）                                                                   |
| `npm run e2e`           | 主な流れの E2E テスト（Playwright。ビルドして、1024px とスマホの画面で動かす）         |
| `npm run typecheck`     | 型チェック                                                                             |
| `npm run lint`          | Lint（oxlint）                                                                         |
| `npm run format`        | Prettier で整形する                                                                    |
| `npm run validate:data` | ゲームデータ（JSON）を確かめる。`-- --strict` で、原本で確かめていない値もエラーにする |

## 公開（GitHub Pages）

`main` に push すると、`.github/workflows/deploy-pages.yml` がチェック（型・Lint・整形・単体テスト・`validate:data --strict`・E2E）を通してから GitHub Pages に公開する。

- 最初の1回だけ、リポジトリの Settings → Pages → Source を「GitHub Actions」にする
- Pages では `https://<ユーザー名>.github.io/<リポジトリ名>/` で開くので、ビルド時に `BASE_PATH` でパスを渡している（手元では `/` のまま）

## ディレクトリ構成

```
docs/                 企画書、学習目標、ステージ設計、紙の試作、データの出典
src/
  domain/             React を使わないロジック（型、栄養の計算、スコア、アレルゲン、献立の枠）
  data/               ゲームデータ（JSON）と、そのスキーマ（zod）・検証
  state/              画面の状態（useReducer）、保存（localStorage）、ステージの点の計算
  ui/screens/         画面（タイトル、営業日をえらぶ、献立作り、結果）
  ui/components/      お客さんカード、料理カード・一覧、トレー、栄養のレーダーチャートなど
  App.tsx             画面の切りかえ
data-src/             食品の一覧（成分値を取り出す前の元データ）
scripts/              データ検証、成分表から foods.json を作るスクリプト
tests/unit/           単体テスト（どのステージにも★3の献立があるかも確かめる）
tests/e2e/            E2E テスト
```

## 遊び方（第6週の試作版）

1. 「はじめる」→ 営業日（ステージ）をえらぶ。前の日に★1以上をとると次の日が開く
2. お客さんカードを見て、料理をトレーへドラッグするか「＋ 置く」をおす。「材料」で材料・アレルゲン・食品群が見られる
3. 栄養のレーダーチャートで、1食の目標（太い円）とくらべながら献立を整える
4. 「提供する」で点と★が出る。足りない栄養素と、足すと点が上がる料理を教えてくれる
5. 進み具合はブラウザに保存される（アカウントは不要）

| 献立作り（1024px）                                   | 結果                                            | スマホ（375px）                               |
| ---------------------------------------------------- | ----------------------------------------------- | --------------------------------------------- |
| ![献立作り](docs/screenshots/kitchen-chromebook.png) | ![結果](docs/screenshots/result-chromebook.png) | ![スマホ](docs/screenshots/kitchen-phone.png) |

## データの直し方

1. `src/data/` の JSON を直す（料理は `dishes.json`、お客さんは `customers.json` など）
   - 食品を足すときは `data-src/food-catalog.json` に書いて、`scripts/import_mext_foods.py` で `foods.json` を作り直す（[docs/data-sources.md](docs/data-sources.md)）
2. `npm run validate:data` を実行して、エラーがないことを確かめる

項目の意味は `src/domain/types.ts` に書いてあります。

## ドキュメント

- [企画書](docs/game-design.md)
- [学習目標とステージの対応表](docs/learning-objectives.md)
- [ステージ設計](docs/stage-design.md)
- [紙で遊ぶ試作とスコア式の確かめ](docs/paper-prototype.md)
- [データの出典と扱い方](docs/data-sources.md)
