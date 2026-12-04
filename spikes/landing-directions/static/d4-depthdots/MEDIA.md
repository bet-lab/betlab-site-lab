# D4 `d4-depthdots` 매체 기록

`media/` 폴더는 git에 올리지 않는다(`static/*/media/` 무시). 아래는 그 안의 파일이 어디서 왔는지다.
모두 Magnific(Premium 계정)의 생성물이고, 실제 장소·건물·설비가 아니다. 화면에는 이 사실을 표시하지 않는다(최종판처럼 다룬다, 2026-12-04 지시) —
실제 사이트 전에 바꿀 목록은 `notes/d4-depthdots.md`의 "화면 밖 기록".
허가: 응답에 허가 이름이 적혀 있지 않았다 — **미확인**(계정 플랜의 생성물 조건을 따름).

원본(PNG)과 가공 스크립트는 `~/scratch/betlab-site-design-2026-12-04/round8/d4-depthdots/work/`(`orig/`, `scripts/bake.py`)에 있다(레포 밖).
가공은 모두 로컬(`bake.py`: Pillow·scipy, `cwebp`)이다. 생성형 가공(업스케일·확장)은 하지 않았다.

## 사진 (생성 이미지, GPT 2.6 · `mode: auto`)

톤의 기준은 아래 "쓰지 않은 것"의 기준 후보 1이고, 여섯 장 모두 그것(세로 판은 같은 장면의 가로 판)을 `references`로 넣어 만들었다.

| 파일 | 종류 | 출처 | 저자 | 허가 | 가공 | 받은 날 |
| --- | --- | --- | --- | --- | --- | --- |
| `s1-water-d.webp` · `g1-water-d.webp` · `s1-water-d-tiny.webp` | 생성 이미지 | GPT 2.6, 4k 16:9(3840×2160), seed 549651. "푸른 시각의 휘어진 물가 산책로, 낮은 눈높이. 왼쪽 앞 불빛 감은 작은 나무 줄, 가운데 왼쪽 호박빛 창의 유리 탑들, 오른쪽 잔잔한 만에 세로로 비친 불빛, 오른쪽 위 3분의 1은 짙은 남색 하늘." 기준 후보 1을 `references`로. https://www.magnific.com/app/creation/UPuDmzEwny | — | 미확인 | `s1`: 2880×1620 WebP q76(여는 사진). `g1`: 768×432 상자 평균(점 하나 = 칸 하나의 평균색) WebP q92. `tiny`: 32×18 자리표시 | 2026-12-04 |
| `s2-facade-d.webp` · `g2-facade-d.webp` | 생성 이미지 | GPT 2.6, 2k 16:9(2688×1520), seed 677295. "같은 밤, 거리 높이에서 비스듬히 본 유리 사무동 입면 — 창의 3분의 1이 호박빛, 젖은 돌 광장에 비친 창, 왼쪽 위 남색 하늘." 같은 기준을 `references`로. https://www.magnific.com/app/creation/aFcy2gGfSh | — | 미확인 | `s2`: 원본 크기 WebP q76(정지 구성에서만). `g2`: 768×432 WebP q92 | 2026-12-04 |
| `s3-roof-d.webp` · `g3-roof-d.webp` | 생성 이미지 | GPT 2.6, 2k 16:9(2688×1520), seed 444657. "같은 밤, 사무동 평지붕 — 둥근 팬 그릴의 실외기 두 줄, 낮은 받침 위 은색 단열 배관, 작은 등, 젖은 지붕에 비친 빛, 뒤로 호박빛 창의 탑들." 같은 기준을 `references`로. https://www.magnific.com/app/creation/vQWOZS2a47 | — | 미확인 | `s3`: 원본 크기 WebP q76(정지 구성에서만). `g3`: 768×432 WebP q92 | 2026-12-04 |
| `s4-street-d.webp` · `g4-street-d.webp` | 생성 이미지 | GPT 2.6, 4k 16:9(3840×2160), seed 96536. "비 갠 밤, 낮은 주거·작은 사무 건물의 조용한 거리, 길 가운데 눈높이 — 양쪽 호박빛 창이 소실점으로, 젖은 노면에 세로로 비친 빛, 위쪽 절반은 남색 하늘." 같은 기준을 `references`로. https://www.magnific.com/app/creation/O6qXfpGynm | — | 미확인 | `s4`: 2880×1620 WebP q76(닫는 사진). `g4`: 768×432 WebP q92 | 2026-12-04 |
| `s1-water-m.webp` · `g1-water-m.webp` · `s1-water-m-tiny.webp` | 생성 이미지 | GPT 2.6, 2k 9:16(1520×2688), seed 933996. 여는 장면을 세로 화면으로 다시 짠 판 — 위 3분의 1이 하늘. `s1-water-d`의 원본을 `references`로. https://www.magnific.com/app/creation/huYJRtnvqL | — | 미확인 | `s1-m`: 원본 크기 WebP q78(휴대폰 여는 사진). `g1-m`: 240×424 WebP q92. `tiny`: 18×32 | 2026-12-04 |
| `s4-street-m.webp` · `g4-street-m.webp` | 생성 이미지 | GPT 2.6, 2k 9:16(1520×2688), seed 703539. 닫는 거리를 세로 화면으로 다시 짠 판 — 위쪽 절반이 하늘. `s4-street-d`의 원본을 `references`로. https://www.magnific.com/app/creation/8aASN8QIrU | — | 미확인 | `s4-m`: 원본 크기 WebP q78(휴대폰 닫는 사진). `g4-m`: 240×424 WebP q92 | 2026-12-04 |

## 깊이 지도 (Depth Anything 3, `images_depth_map`, maxSize 2048)

받은 그대로는 16비트 회색이고 **가까운 곳이 어둡다**(도구 설명과 반대). 하늘은 한 값으로 눌려 있다.
가공(`bake.py`): ① 여는 장면 가로·세로 판의 가까운 물 위에 '멀다'고 잘못 읽힌 흰 얼룩을 그 줄의 중앙값으로 메움 ② 5×5 중앙값 필터(창의 등 하나가 멀게 읽힌 점 제거)
③ 격자 크기로 줄임 ④ 5×5 안의 깊이 폭이 0.06을 넘는 가장자리 화소를 가까운 쪽·먼 쪽 가운데 가까운 값으로 붙임(탑과 하늘 사이에 늘어진 점의 막이 생기지 않게) ⑤ √깊이를 8비트 PNG로(가까운 깊이의 정밀도를 남김).

| 파일 | 출처 | 받은 날 |
| --- | --- | --- |
| `z1-water-d.png`(768×432) | `s1-water-d` 원본에서. https://www.magnific.com/app/creation/xSmYXlqjfW | 2026-12-04 |
| `z2-facade-d.png`(768×432) | `s2-facade-d` 원본에서. https://www.magnific.com/app/creation/1lIzes0r4r | 2026-12-04 |
| `z3-roof-d.png`(768×432) | `s3-roof-d` 원본에서. https://www.magnific.com/app/creation/w4Qpv4N7EI | 2026-12-04 |
| `z4-street-d.png`(768×432) | `s4-street-d` 원본에서. https://www.magnific.com/app/creation/u5MNY5oQLD | 2026-12-04 |
| `z1-water-m.png`(240×424) | `s1-water-m` 원본에서. https://www.magnific.com/app/creation/jUhWBzeLD0 | 2026-12-04 |
| `z4-street-m.png`(240×424) | `s4-street-m` 원본에서. https://www.magnific.com/app/creation/VX4kwbTMMU | 2026-12-04 |

## 쓰지 않은 것 (계정 라이브러리에만 있음)

기준 장면 후보 3장(GPT 2.6, 1k 16:9, 1344×752). 후보 1(seed 84544, https://www.magnific.com/app/creation/UPuDtQNwny )을 톤의 기준으로 삼았다 —
세 장 가운데 탑의 창 격자가 가장 또렷하고 오른쪽 위 하늘이 가장 어둡다. 나머지 둘: https://www.magnific.com/app/creation/BhZlP2koQR , https://www.magnific.com/app/creation/SyEMIuMUb8 .

점의 구름·흐르는 띠·피사계 심도는 모두 코드로 그린다(WebGL2). 영상은 없다.
