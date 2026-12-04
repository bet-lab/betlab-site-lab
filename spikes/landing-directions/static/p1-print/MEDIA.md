# P1 겹치는 인쇄면 매체 기록

`media/`는 git이 무시한다. 사진 셋과 영상 하나, 모두 Magnific 스톡의 무료 항목이다(생성물 없음). 받은 경로는
`stock_to_creation` → `creations_register_download(license: true)` → `originals[].url`. 실제 청구는 `creations_cost`로 받은 다섯 건 모두 0 크레딧
(아래 넷 + 받았다가 쓰지 않은 유리 입면 한 장).
허가: 응답에 허가 이름이 적혀 오지 않았다 — **미확인**(Magnific 계정 플랜으로 허가 처리된 원본). 화면에는 "Temporary stock"을 작게 표시한다.
잉크색·망점·종이 질감은 파일에 굽지 않고 셰이더가 그린다. 사진 파일은 흑백이다.

| 파일 | 종류 | 출처 | 저자 | 허가 | 가공 | 받은 날 |
|---|---|---|---|---|---|---|
| `a-city.webp` | 스톡 사진 | Magnific 무료 사진 "Beautiful architecture building in Seoul City" · https://www.magnific.com/free-photo/beautiful-architecture-building-seoul-city_3801483.htm | lifeforstock | 미확인(플랜 허가 원본) | 5184×3888 → 1800×1350 흑백, 곡선으로 대비, WebP q72 | 2026-12-04 |
| `b-valves.webp` | 스톡 사진 | Magnific 무료 사진 "Steel pipelines and cables in a plant" · https://www.magnific.com/free-photo/steel-pipelines-cables-plant_1175204.htm | fanjianhua | 미확인(플랜 허가 원본) | 7952×5304 → 1800×1201 흑백, 곡선, WebP q80 | 2026-12-04 |
| `c-glass.webp` | 스톡 사진 | Magnific 무료 사진 "Modern glass architecture low angle shot" · https://www.magnific.com/free-photo/modern-glass-architecture-low-angle-shot_7630373.htm | wirestock | 미확인(플랜 허가 원본) | 3264×4896 → 1200×1800 흑백, 곡선으로 중간톤을 눌러 멀리언을 살림, WebP q80 | 2026-12-04 |
| `fans-1920.mp4` · `fans-1920.webm` | 스톡 영상 | Magnific 무료 영상 "Taipei City Rooftops 13" · https://www.magnific.com/free-video/taipei-city-rooftops-13_30454 | magnific | 미확인(플랜 허가 원본) | 3840×2160 25 fps 5.04 s, 소리 있음 → 0.64~5.04 s의 끝 0.64 s를 처음 0.64 s로 교차해 4.4 s 이음매 없는 반복, 1920×1080, 소리 뺌, H.264 crf 25 / VP9 crf 36 | 2026-12-04 |
| `fans-720p.mp4` · `fans-720p.webm` | 스톡 영상(세로 판) | 위와 같음 | magnific | 미확인 | 같은 반복을 x 2285에서 998×2160으로 세로로 잘라(오른쪽 팬이 가운데) 720×1560 | 2026-12-04 |
| `fans-poster-1920.webp` · `fans-poster-720.webp` | 포스터 | 위 반복의 첫 프레임 | magnific | 미확인 | WebP q78 | 2026-12-04 |

받았지만 쓰지 않은 것: Magnific 무료 사진 "Modern glass building architecture with blue sky clouds"
(https://www.magnific.com/free-photo/modern-glass-building-architecture-with-blue-sky-clouds_9859308.htm, ArthurHidden, 0 크레딧).
처음의 먹 면이었으나 멀리언이 가늘어 망점에서 회색 얼룩으로만 읽혀, 굵은 격자의 위 사진으로 바꿨다. 파일은 작업 폴더에만 있다.

원본과 중간 파일은 레포 밖 `~/scratch/betlab-site-design-2026-12-04/p1-print-work/`(`originals/`, `proc/`)에 있다.
영상 위쪽 가장자리에 사람 하나가 아주 작게(위에서 내려다본 모습, 얼굴 없음) 지나간다.
