# O1 표본실 매체 기록

`media/`는 git이 무시한다. 이 시안의 그림은 **모두 생성물**이다(Magnific MCP, 2026-12-04, Premium 계정의 Personal 프로젝트).
화면에는 무대 오른쪽 아래와 정지 구성 끝에 `Generated images`를, 푸터에 `Design study O1 · generated images`를 표시한다.
허가: 생성·편집 도구의 응답에 허가 이름이 적혀 있지 않았다 — **미확인**(계정 플랜의 생성물 조건을 따른다). 채택할 때 확인한다.
저자 칸은 생성물이라 비운다. 파일 주소는 만료되므로 적지 않고, 출처는 creation 페이지(`https://www.magnific.com/app/creation/<id>`)로 남긴다.

## 표본 15개 — `media/s/<이름>.webp`, `-b1.webp`, `-b2.webp`

모델 GPT 2.6(`gpt-2-6`), 1:1, 2k(2048×2048). 기준 한 장(히트펌프 1k 후보 셋 중 `1lIAOAOr4r`, seed 513809)을 `references`로 넣어 한 장씩 만들었다.
공통 프롬프트: "Studio product render of a single architectural scale model: **<대상>**. Same matte white and very pale grey model-making material,
same soft lighting, same three-quarter camera angle from slightly above and same seamless plain light grey backdrop as the reference image.
Monochrome, no colour. Object centred … filling about 70% of the frame. The object floats, only a very faint soft shadow. … No text, no logos, no labels, no people."

가공(모두 같음): `images_remove_background`(투명 PNG) → 물체의 경계 상자를 잘라 정사각형 캔버스의 88%에 맞춤(모든 표본이 같은 상자) →
1024px WebP(q84) + 미리 흐린 판 둘(σ7 → 512px, σ22 → 256px; 알파를 곱한 채로 흐림). 위 순서가 가공의 전부다(쓴 스크립트는 레포 밖 작업 폴더 `~/scratch/betlab-site-design-2026-12-04/o1-objects-work/tools/process.py`에 있고 공개하지 않는다).

| 파일 | 종류 | 대상(프롬프트 요지) | 생성 id · seed | 배경 제거 id | 추가 가공 | 받은 날 |
|---|---|---|---|---|---|---|
| `heat-pump` | 생성 | air-source heat pump outdoor unit | `eIirEb7dqL` · 35292 | `eIiru3MdqL` | — | 2026-12-04 |
| `curtain-wall` | 생성 | unitised glass curtain wall fragment, 3 × 3 bays, anchors | `O6qezVIynm` · 687389 | `9Zko0rQNYZ` | — | 2026-12-04 |
| `wall-section` | 생성 | cut-away insulated external wall, layers stepped back | `cpOHtQQ0eP` · 886471 | `P35XW1R42C` | — | 2026-12-04 |
| `window` | 생성 | triple-glazed window unit, corner cut away | `jUhn9zELD0` · 741163 | `3zjmDlvREY` | — | 2026-12-04 |
| `pv` | 생성 | six-panel photovoltaic array on a frame | `iGxtVt93uK` · 740027 | `TdPbv6dVNR` | — | 2026-12-04 |
| `valve` | 생성 | pipework with gate valve, flanges, elbow | `cpOHt550eP` · 652668 | `yibdY1IPW9` | — | 2026-12-04 |
| `duct` | 생성 | rectangular duct with elbow, branch, damper | `VX45vrKMMU` · 657374 | `8aAlbWkIrU` | — | 2026-12-04 |
| `sensor` | 생성 | wall-mounted room sensor, blank round window, probe | `xSmz409jfW` · 670832 | `YM7QI44WeC` | 배경 제거가 앞면 원판에 구멍을 내서, 막힌 구멍을 메우고 색을 원본 렌더에서 가져옴 | 2026-12-04 |
| `tank` | 생성 | vertical thermal storage tank | `gOC03eGSXO` · 804280 | `1lIAPfcr4r` | — | 2026-12-04 |
| `hx` | 생성 | plate heat exchanger | `huYwk93vqL` · 340387 | `LwvY6F3swO` | — | 2026-12-04 |
| `cooling-tower` | 생성 | rooftop cooling tower | `DoNkfgPpcl` · 690349 | `YM7QINNWeC` | — | 2026-12-04 |
| `building` | 생성 | three-storey office building massing model | `1lIAyM9r4r` · 468620 | `xSmz9QejfW` | — | 2026-12-04 |
| `city-block` | 생성 | city block on a base plate, about twelve buildings | `ks82OMv16B` · 931905 | `w4QMAr27EI` | — | 2026-12-04 |
| `borehole` | 생성 | ground core sample with a U-loop borehole, quarter cut away | `lJfciIfgv9` · 216642 | `6ArIVwSiJO` | — | 2026-12-04 |
| `radiant-floor` | 생성 | cut-away radiant floor slab with pipes | `3zjmMkoREY` · 57702 | `CqTyL83EEy` | — | 2026-12-04 |

## 분해 장면 — `media/x/f000.webp … f087.webp`, `media/x/end.webp`

| 파일 | 종류 | 출처 | 가공 | 받은 날 |
|---|---|---|---|---|
| `x/end.webp` | 생성 이미지 | GPT 2.6, 2k, `references`: 히트펌프 `eIirEb7dqL`. "Exploded view of the exact same heat pump scale model … parts float separately … The compressor cylinder alone is a warm amber colour …" · `iGxtMbY3uK` · seed 609963 | 1600px WebP(q80) | 2026-12-04 |
| `x/f000–f087.webp` | 생성 영상의 프레임 | Kling 2.5(`kling-25`), 5초, 1:1, 1080p(1440×1440, 24fps, 122프레임), 시작 프레임 `eIirEb7dqL` · 끝 프레임 `iGxtMbY3uK`. "Technical exploded-view animation … every part only slides apart in a straight line … Locked-off static camera …" · `mEnUxGbhJQ` | 122프레임에서 88장을 고르게 뽑아 1080px WebP(q72). 소리 없음. 스크립트 `tools/frames.py` | 2026-12-04 |

## 포스터 — `media/poster-wide.webp`, `media/poster-phone.webp`

생성물이 아니라 이 페이지의 무대가 그린 진입 프레임이다(위 표본들로 구성). `?poster`로 연 페이지가 캔버스를 PNG로 내놓고(`tools/poster.mjs`),
`cwebp -q 80`으로 내보냈다(2880×1800, 780×1688). 캔버스가 뜨기 전에 깔리는 정지 그림이고, reduced motion·WebGL 없는 화면의 첫 장면이기도 하다.

## 쓰지 않은 것

- 기준 후보 `s7aWNYjl8e`, `fH0OrOSCDY`(히트펌프 1k) — 고르지 않음.
- 벽체 분해 끝 프레임 `vQW7rG1a47`(단열재 전체가 호박색) — 호박색이 너무 넓어 히트펌프 쪽을 택함. 벽체 표본은 분해하지 않는다.
- 첫 분해 영상 `EbVPliguuO` — 앞판이 문처럼 돌아 열리고 없는 팔이 생겨, 프롬프트를 고쳐 한 번 다시 만든 것(`mEnUxGbhJQ`)을 쓴다.
