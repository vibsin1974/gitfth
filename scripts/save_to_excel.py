#!/usr/bin/env python3
"""검색 결과 JSON을 엑셀 파일로 저장한다."""

import json
import sys
from pathlib import Path

from openpyxl import Workbook
from openpyxl.styles import Font
from openpyxl.utils import get_column_letter

SCRIPT_DIR = Path(__file__).resolve().parent
DEFAULT_INPUT = SCRIPT_DIR / "data" / "busan_results.json"
DEFAULT_OUTPUT = SCRIPT_DIR.parent / "output" / "부산_약국_병원_리스트.xlsx"
COLUMNS = ["이름", "구분", "주소", "전화번호", "출처 URL"]


def save_results_to_excel(results: list[dict], output_path: str) -> None:
    wb = Workbook()
    ws = wb.active
    ws.title = "부산 약국 병원"

    ws.append(COLUMNS)
    for cell in ws[1]:
        cell.font = Font(bold=True)

    for row in results:
        ws.append([row.get(col, "") for col in COLUMNS])

    for i, col in enumerate(COLUMNS, start=1):
        max_len = max([len(col)] + [len(str(row.get(col, ""))) for row in results])
        ws.column_dimensions[get_column_letter(i)].width = max_len + 4

    Path(output_path).parent.mkdir(parents=True, exist_ok=True)
    wb.save(output_path)


def main() -> None:
    input_path = Path(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT_INPUT
    output_path = Path(sys.argv[2]) if len(sys.argv) > 2 else DEFAULT_OUTPUT
    results = json.loads(input_path.read_text(encoding="utf-8"))
    save_results_to_excel(results, str(output_path))
    print(f"{len(results)}건 저장 완료: {output_path}")


if __name__ == "__main__":
    main()
