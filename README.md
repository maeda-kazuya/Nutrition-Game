# まんぷく食堂（仮）

調理や栄養学を学び始めた高校生向けの、献立経営シミュレーションゲームです。
お客さんに合う一食分の献立を作り、栄養バランス・満足度・コストで評価されます。
家庭科の授業や自習の補助教材として、Webブラウザで遊べます。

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
| `npm run typecheck`     | 型チェック                                                                             |
| `npm run lint`          | Lint（oxlint）                                                                         |
| `npm run format`        | Prettier で整形する                                                                    |
| `npm run validate:data` | ゲームデータ（JSON）を確かめる。`-- --strict` で、原本で確かめていない値もエラーにする |

## ディレクトリ構成

```
docs/                 企画書、学習目標、ステージ設計、紙の試作、データの出典
src/
  domain/             React を使わないロジック（型、栄養の計算）
  data/               ゲームデータ（JSON）と、そのスキーマ（zod）・検証
  App.tsx             画面（今はタイトル画面だけ）
data-src/             食品の一覧（成分値を取り出す前の元データ）
scripts/              データ検証、成分表から foods.json を作るスクリプト
tests/unit/           単体テスト
```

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
