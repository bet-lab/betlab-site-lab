# M1 매체 기록

`media/`는 git이 무시한다. 화면의 그림은 전부 Magnific에서 만든 생성물이다(받은 날 2026-12-04). 사진·스톡은 없다.
화면에는 무대 오른쪽 아래에 `Generated image`를 작게 표시한다. 원본과 가공 스크립트는 레포 밖 `~/scratch/betlab-site-design-2026-12-04/m1-material-work/`
(`orig/`, `tools/bake.sh`)에 있다.

허가: 생성 도구의 응답에 사용 허가 문구가 없었다 — **미확인**(계정의 Premium 플랜 생성물 조건을 따로 확인해야 한다).

## 정지 렌더 (모델 GPT 2.6 · `mode: auto` · 16:9 · 2k → 2688×1520)

| 파일 | 종류 | 출처 | 저자 | 허가 | 가공 | 받은 날 |
|---|---|---|---|---|---|---|
| `d/s1.webp`, `m/s1.webp` | 생성 이미지 | 기준 장면. 프롬프트 요지: 따뜻한 상아색 스튜디오에 떠 있는, 어긋나게 쌓인 콘크리트 판 셋(창·문 없음, 정육면체에 가까운 비례), 3/4 시점, 카메라 고정. 시드 287387 · https://www.magnific.com/app/creation/6ArI0yyiJO | — | 미확인 | 아래 "가공" | 2026-12-04 |
| `d/s2.webp`, `m/s2.webp` | 생성 이미지 | 기준 장면을 `references`로. 요지: 같은 형태·카메라, 재질만 유리 + 안에서 호박빛으로 빛나는 격자, 배경은 옅은 하늘색 쪽으로. 시드 648839 · https://www.magnific.com/app/creation/YM7Q8vaWeC | — | 미확인 | 〃 | 2026-12-04 |
| `d/s3.webp`, `m/s3.webp` | 생성 이미지 | 기준 장면을 `references`로. 요지: 면이 사라지고 가는 금속 막대의 그물만, 옅은 하늘색 배경. 시드 847776 · https://www.magnific.com/app/creation/9ZkoceWNYZ | — | 미확인 | 〃 | 2026-12-04 |
| `d/s4.webp`, `m/s4.webp` | 생성 이미지 | 기준 장면을 `references`로. 요지: 형태가 따뜻한 빛의 가닥으로 풀려 오른쪽으로 흐름, 바닥에 그림자 대신 빛. 시드 751284 · https://www.magnific.com/app/creation/xSmz4ADjfW | — | 미확인 | 〃 | 2026-12-04 |
| `d/s5.webp`, `m/s5.webp` | 생성 이미지 | 기준 장면을 `references`로. 요지: 다시 단단한 덩어리(무광 미색 미장), 판 사이 틈에 호박빛, 상아색 배경. 시드 657161 · https://www.magnific.com/app/creation/1lIAyAgr4r | — | 미확인 | 〃 | 2026-12-04 |

쓰지 않은 기준 후보 2장(같은 프롬프트, 시드 287385·287386 추정 — `count: 3`의 앞 두 장):
https://www.magnific.com/app/creation/s7aWN1Dl8e , https://www.magnific.com/app/creation/UPuVRLCwny

## 전환 영상 (모델 Kling 2.5 · 5초 · 1080p(1912×1080) · 24fps 122프레임 · 시작·끝 프레임 지정 · 소리 없음)

| 파일 | 종류 | 출처 | 저자 | 허가 | 가공 | 받은 날 |
|---|---|---|---|---|---|---|
| `d/t1/000–060.webp`, `m/t1/…` | 생성 영상의 프레임 열 | 시작 s1 → 끝 s2. 요지: 카메라 고정, 재질의 물결이 왼쪽에서 오른쪽으로 지나가며 콘크리트가 유리로, 빛이 상아색에서 하늘색으로. https://www.magnific.com/app/creation/UPuVZqBwny | — | 미확인 | 아래 "가공" | 2026-12-04 |
| `d/t2/…`, `m/t2/…` | 〃 | 시작 s2 → 끝 s3. 요지: 유리가 옅어져 사라지고 안의 빛이 잦아들며 금속 막대의 그물만 남음. https://www.magnific.com/app/creation/MB9Ka2mDCm | — | 미확인 | 〃 | 2026-12-04 |
| `d/t3/…`, `m/t3/…` | 〃 | 시작 s3 → 끝 s4. 요지: 막대가 빛나기 시작해 빛의 가닥으로 풀려 오른쪽으로 흐름. https://www.magnific.com/app/creation/xSmz4HsjfW | — | 미확인 | 〃 | 2026-12-04 |
| `d/t4/…`, `m/t4/…` | 〃 | 시작 s4 → 끝 s5. 요지: 가닥이 모여 미색의 단단한 면으로 굳고, 빛은 판 사이 틈에만 남음. https://www.magnific.com/app/creation/tCzS5XGmZJ | — | 미확인 | 〃 | 2026-12-04 |

영상의 `negativePrompt`: camera movement, zoom, pan, object rotation, object moving, shape change, extra objects, text, people, flicker, cuts.

## 가공 (`tools/bake.sh`, ffmpeg → PNG → `cwebp`)

- **가로 판 `d/`**: 정지 그림은 2560×1448 WebP(q88, 45~131KB). 프레임은 영상에서 한 장 걸러 61장씩, 원래 크기 1912×1080 WebP(q80, 장당 약 36KB).
- **세로 판 `m/`**(휴대폰): 같은 그림의 가운데 42.5%를 잘라, 물체가 없는 배경의 위 15%와 아래 8%를 세로로 늘려(가로로 흐리게) 390:844 비례로 만든다.
  물체는 화면 높이의 46%에 온다. 정지 그림 1080×2337(q86, 28~108KB), 프레임 720×1558(q80, 장당 약 25KB).
  새로 그려 넣은 화소는 없다(생성 확장이 아니라 배경의 연장).
- 합계 약 16MB(가로 9.2MB, 세로 6.3MB). 한 기기는 한 판만 받는다. 첫 화면에 필요한 것은 `s1.webp` 한 장(86KB 또는 63KB)이다.
