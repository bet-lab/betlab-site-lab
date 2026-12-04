# K6 모형과 판독 렌즈 — 매체 기록

`media/`는 git이 무시한다. 이 시안의 그림은 **모두 생성물**이다(Magnific MCP, 2026-12-04, Premium 계정의 Personal 프로젝트).
화면에는 무대 왼쪽 아래에 `Generated images`를, 푸터에 `Design study K6. The model and its readings are generated images, not a real site or lab data.`를 표시한다.
허가: 생성·편집 도구의 응답에 허가 이름이 적혀 있지 않았다 — **미확인**(계정 플랜의 생성물 조건을 따른다). 채택할 때 확인한다.
저자 칸은 생성물이라 비운다. 파일 주소는 만료되므로 적지 않고, 출처는 creation 페이지(`https://www.magnific.com/app/creation/<id>`)로 남긴다.

## 원본 (creation)

| id | 무엇 | 모델 · 크기 · 시드 | 프롬프트 요지 | 쓰임 |
| --- | --- | --- | --- | --- |
| `mEn7RoHhJQ`, `WDJqlGHcXe`, `0ey5SnxTfW` | 기준 모형 탐색 3장 | GPT 2.6 · 1k 1344×752 · 셋째 seed 377565 | 박물관 전시급 무광 흰색 건축 모형(사무동·중정 있는 학교·주거동 둘·옥상 설비와 굴뚝 둘이 있는 에너지 플랜트·작은 나무)이 한 받침 위에. 높은 3/4 시점, 부드러운 스튜디오 빛, 왼쪽 1/3은 빈 배경. 글자·사람·차 없음 | 셋째(`0ey5SnxTfW`)를 채택. 나머지 둘은 쓰지 않음 |
| `ks8GeVc16B` | 가로 기준 그림(채택본) | Magnific Creative 업스케일 2x(subtle, ThreeDRenders) · 2688×1504 | `0ey5SnxTfW`를 2배로. "crisp sharp edges, fine window mullions, matte white resin, no text" | **가로 판의 바탕.** 아래 읽기 셋의 `references` |
| `huYJ2AlvqL` | 세로 기준 그림 | GPT 2.6 · 2k 1520×2688 · seed 920517 · `references: 0ey5SnxTfW` | 같은 모형·같은 재질·같은 빛, 세로 구도, 모형은 아래 2/3, 위 1/3은 빈 배경 | **세로(휴대폰) 판의 바탕.** 아래 읽기 셋의 `references` |
| `ov2giP9829`, `CqT4Y2BEEy` | 깊이 지도(가로·세로) | Depth Anything 3 · 원본과 같은 크기 16bit | — | 시차(받은 파일은 먼 곳이 밝았다 — 뒤집어 썼다) |
| `79FeCCbJAL` | 열 읽기(가로) | GPT 2.6 · 2k 2688×1520 · seed 484651 · `references: ks8GeVc16B` | "Keep this exact image … pixel-aligned" + 열화상: 찬 면은 코발트·남색, 창은 호박빛, 옥상 설비·배관·굴뚝은 주황~옅은 노랑, 나무는 옅은 청록 | 렌즈 안 읽기 1 |
| `3zjv1QwREY` | 구조 읽기(가로) | GPT 2.6 · 2k 2688×1520 · seed 809453 · `references: ks8GeVc16B` | 같은 머리말 + 구조 엑스레이: 따뜻한 먹색 바탕, 벽은 어두운 반투명, 기둥·슬래브·보·계단실이 가는 상아색 선. 파랑·초록 없음 | 렌즈 안 읽기 2 |
| `ks8GovV16B` | 신호 읽기(가로) | GPT 2.6 · 2k 2688×1520 · seed 349411 · `references: ks8GeVc16B` | 같은 머리말 + 점 구름: 검은 바탕, 모든 면이 고운 은백색 점, 창과 옥상 설비의 점은 호박색 | 렌즈 안 읽기 3 |
| `bxXZpcU5Y2` | 열 읽기(세로) | GPT 2.6 · 2k 1520×2688 · seed 316888 · `references: huYJ2AlvqL` | 가로와 같은 프롬프트 | 휴대폰 읽기 1 |
| `P35oHCa42C` | 구조 읽기(세로) | GPT 2.6 · 2k 1520×2688 · seed 682401 · `references: huYJ2AlvqL` | 가로와 같은 프롬프트 | 휴대폰 읽기 2 |
| `UPuDuDQwny` | 신호 읽기(세로) | GPT 2.6 · 2k 1520×2688 · seed 822963 · `references: huYJ2AlvqL` | 가로와 같은 프롬프트 | 휴대폰 읽기 3 |

## 싣는 파일 — `media/` (전체 4.0MB)

가공은 모두 레포 밖 작업 폴더의 스크립트로 했다(`~/scratch/betlab-site-design-2026-12-04/round8/k6-model/work/` — `register.py`, `build_media.py`).

| 파일 | 종류 | 출처 | 저자 | 허가 | 가공 | 받은 날 |
| --- | --- | --- | --- | --- | --- | --- |
| `land-base.webp` (3108×1804, 541KB) · `land-base-h.webp` (1554×902, 110KB) | 생성 | `ks8GeVc16B` | — | 미확인 | 감마 0.9로 흰색을 조금 띄움. 왼쪽 420px·위 300px에 배경을 이어 붙이고(가장자리 복제 → 흐림 → 한 색 `rgb(206,199,198)`으로 수렴), WebP q86 | 2026-12-04 |
| `land-heat.webp` (472KB) · `-h` (163KB) | 생성 | `79FeCCbJAL` | — | 미확인 | 2688×1504로 맞춘 뒤 **기준 그림에 정합**(윤곽 지도의 블록 매칭으로 매끄러운 변위장을 구해 당김. 적용 중앙값 1.0px, 남은 어긋남 최대 0.9px — 2688 폭 기준). 같은 여백, 바탕색 `rgb(0,1,99)`, WebP q84 | 2026-12-04 |
| `land-frame.webp` (415KB) · `-h` (129KB) | 생성 | `3zjv1QwREY` | — | 미확인 | 위와 같음(적용 중앙값 2.5px, 남은 어긋남 p95 1.7px·최대 6.4px). 바탕색 `rgb(32,29,26)` | 2026-12-04 |
| `land-points.webp` (681KB) · `-h` (166KB) | 생성 | `ks8GovV16B` | — | 미확인 | 위와 같음(적용 중앙값 1.0px, 남은 어긋남 p95 1.2px·최대 3.0px). 바탕색 검정 | 2026-12-04 |
| `land-depth.webp` (777×451, 5KB) | 생성 | `ov2giP9829` | — | 미확인 | 뒤집어 가까운 곳을 밝게, 흐림 3px, 1/4 크기 회색 WebP | 2026-12-04 |
| `phone-base.webp` (1520×3288, 240KB) | 생성 | `huYJ2AlvqL` | — | 미확인 | 감마 0.9, 위 600px에 배경을 이어 붙임(한 색 `rgb(205,199,199)`으로 수렴), WebP q86 | 2026-12-04 |
| `phone-heat.webp` (301KB) | 생성 | `bxXZpcU5Y2` | — | 미확인 | 기준 그림에 정합(남은 어긋남 최대 2.1px — 1520 폭 기준), 같은 여백 | 2026-12-04 |
| `phone-frame.webp` (276KB) | 생성 | `P35oHCa42C` | — | 미확인 | 정합(남은 어긋남 최대 2.9px), 같은 여백 | 2026-12-04 |
| `phone-points.webp` (479KB) | 생성 | `UPuDuDQwny` | — | 미확인 | 정합(남은 어긋남 최대 2.4px), 같은 여백 | 2026-12-04 |
| `phone-depth.webp` (380×822, 5KB) | 생성 | `CqT4Y2BEEy` | — | 미확인 | 가로와 같음 | 2026-12-04 |

판의 크기·안쪽 원본의 자리·가장자리 색은 `src/lib/k6-model/plate.ts`에 옮겨 적었다(가공 스크립트가 낸 `plates.json`의 값).
