# 부산 약국/병원 검색 → 엑셀 저장 워크플로우

1. Claude(에이전트)가 WebSearch/WebFetch로 검색한 결과를 `scripts/data/busan_results.json`에 저장한다.
2. `pip install openpyxl`
3. `python3 scripts/save_to_excel.py` 실행 → `output/부산_약국_병원_리스트.xlsx` 생성

다른 지역·업종으로 다시 수집하려면 1번 단계에서 검색어(예: `"부산 해운대구 약국"`)만
바꿔서 `busan_results.json`을 갱신한 뒤 3번 스크립트를 다시 실행하면 된다.
