"""
日本食品標準成分表（八訂）増補2023年の Excel から、ゲームで使う食品の成分値を取り出して
src/data/foods.json を作る。

使い方（Python 3.10 以上、openpyxl が必要）:
    pip install openpyxl
    python scripts/import_mext_foods.py <成分表Excelのパス>

Excel は文部科学省のページの「第2章（データ）」:
    https://www.mext.go.jp/a_menu/syokuhinseibun/mext_00001.html

値の読み方:
- 「Tr」「(Tr)」「(0)」は 0 にする
- 「(12.3)」のような推計値は、かっこを外して 12.3 にする
- 「-」（未測定）は 0 にして、警告を出す
"""

import json
import re
import sys
from pathlib import Path

import openpyxl

ROOT = Path(__file__).resolve().parent.parent
CATALOG = ROOT / "data-src" / "food-catalog.json"
OUTPUT = ROOT / "src" / "data" / "foods.json"

# ゲームの栄養素キー → 成分表の成分識別子
COLUMNS = {
    "energy": "ENERC_KCAL",
    "protein": "PROT-",
    "fat": "FAT-",
    "carbohydrate": "CHOCDF-",
    "fiber": "FIB-",
    "calcium": "CA",
    "iron": "FE",
    "vitaminA": "VITA_RAE",
    "vitaminB1": "THIA",
    "vitaminC": "VITC",
    "folate": "FOL",
    "salt": "NACL_EQ",
}


def parse_value(raw, where, warnings):
    if raw is None:
        warnings.append(f"{where}: 空欄 → 0")
        return 0.0
    if isinstance(raw, (int, float)):
        return float(raw)
    s = str(raw).strip()
    if s in ("Tr", "(Tr)", "(0)", "0"):
        return 0.0
    if s in ("-", ""):
        warnings.append(f"{where}: 未測定（{s or '空'}）→ 0")
        return 0.0
    m = re.fullmatch(r"\(?(\d+(?:\.\d+)?)\)?", s)
    if not m:
        raise ValueError(f"{where}: 読めない値 {s!r}")
    return float(m.group(1))


def main():
    if len(sys.argv) != 2:
        print(__doc__)
        sys.exit(2)
    wb = openpyxl.load_workbook(sys.argv[1], read_only=True, data_only=True)
    ws = wb["表全体"]
    rows = list(ws.iter_rows(values_only=True))

    header_row = next(r for r in rows if r and r[3] == "成分識別子")
    col_index = {}
    for key, ident in COLUMNS.items():
        idx = [i for i, v in enumerate(header_row) if v and str(v).strip() == ident]
        if len(idx) != 1:
            raise SystemExit(f"成分識別子 {ident} の列が見つからない（{len(idx)} 件）")
        col_index[key] = idx[0]

    by_code = {str(r[1]).strip(): r for r in rows if r and r[1] and re.fullmatch(r"\d{5}", str(r[1]).strip())}
    updated = next((v for r in rows[:3] if r for v in r if v and "更新日" in str(v)), "")

    catalog = json.loads(CATALOG.read_text(encoding="utf-8"))["foods"]
    warnings = []
    foods = []
    for item in catalog:
        row = by_code.get(item["mextCode"])
        if row is None:
            raise SystemExit(f"{item['id']}: 食品番号 {item['mextCode']} が成分表にない")
        per100g = {
            key: round(parse_value(row[i], f"{item['id']}({item['mextCode']}).{key}", warnings), 3)
            for key, i in col_index.items()
        }
        foods.append(
            {
                "id": item["id"],
                "mextCode": item["mextCode"],
                "mextName": re.sub(r"\s+", " ", str(row[3]).replace("　", " ")).strip(),
                "name": item["name"],
                "foodGroup": item["foodGroup"],
                "per100g": per100g,
                "allergens": item["allergens"],
                "pricePer100g": item["pricePer100g"],
                "verified": True,
            }
        )

    OUTPUT.write_text(json.dumps(foods, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"{len(foods)} 件を {OUTPUT.relative_to(ROOT)} に書き出した（成分表 {updated}）")
    for w in warnings:
        print("⚠", w)


if __name__ == "__main__":
    main()
