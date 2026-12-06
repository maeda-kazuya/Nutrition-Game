/**
 * データ検証：npm run validate:data
 *   --strict を付けると、警告（原本でまだ確かめていない値など）もエラーとして扱う
 */
import { rawGameData } from '../src/data/index'
import { parseGameData } from '../src/data/load'
import { validateGameData } from '../src/data/validate'

const strict = process.argv.includes('--strict')

let report
try {
  report = validateGameData(parseGameData(rawGameData))
} catch (e) {
  console.error('✗ JSON の形がスキーマと合わない')
  console.error(e)
  process.exit(1)
}

for (const w of report.warnings) console.warn(`⚠ ${w}`)
for (const e of report.errors) console.error(`✗ ${e}`)

const failed = report.errors.length > 0 || (strict && report.warnings.length > 0)
console.log(
  failed
    ? `\nデータ検証：失敗（エラー ${report.errors.length} 件、警告 ${report.warnings.length} 件）`
    : `\nデータ検証：OK（警告 ${report.warnings.length} 件）`,
)
process.exit(failed ? 1 : 0)
