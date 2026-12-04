# A4 매체 기록

`media/`는 git이 무시한다. 화면의 그림은 전부 Magnific에서 만든 생성물이다(받은 날 2026-12-04). 사진·스톡은 없다.
화면에는 출처·생성물 표시를 두지 않는다(2026-12-04부터, 시안을 최종판처럼 다루기로 함). 이 목록이 그 기록이고, 실제 사이트 전에는 이 생성물들을 연구실이 쓸 그림으로 바꾸거나 사용 허가를 확인해야 한다.
원본과 가공 스크립트는 레포 밖 `~/scratch/betlab-site-design-2026-12-04/round8/a4-lightlines/work/`(`orig/`, `tools/bake.sh`)에 있다.

허가: 생성 도구의 응답에 사용 허가 문구가 없었다 — **미확인**(계정의 Premium 플랜 생성물 조건을 따로 확인해야 한다).

가공(공통): 정지 렌더는 원본 해상도 그대로 `cwebp -q 92 -m 6 -sharp_yuv`. 전환 영상은 활성 구간의 2프레임마다 한 장을
1912×1080 그대로 `cwebp -q 74`(t1 원본 6–90 → 43장, t2 4–120 → 59장, t3 20–120 → 51장, t4 0–120 → 61장). 소리 없음.

## 데스크톱 정지 렌더 (모델 GPT 2.6 · `mode: auto` · 16:9 · 2k → 2688×1520)

| 파일 | 종류 | 출처 | 저자 | 허가 | 가공 | 받은 날 |
|---|---|---|---|---|---|---|
| `d/s2.webp` | 생성 이미지 | **기준 장면**(모서리가 켜진 상태). 요지: 짙은 파란 검정의 스튜디오와 윤이 나는 바닥, 받침 위 유리 덩어리 아홉 채를 살짝 높은 3/4 시점에서, 모든 모서리가 머리카락 굵기의 호박빛·옅은 푸른빛 선, 위쪽 절반과 왼쪽 3분의 1은 비움, 격자 바닥·렌즈 플레어·보라 없음. 시드 165544 · https://www.magnific.com/app/creation/BhZlyVwoQR | — | 미확인 | 위 공통 | 2026-12-04 |
| `d/s1.webp` | 생성 이미지 | 기준을 `references`로. 요지: 같은 장면·카메라, 선이 모두 꺼지고 윤곽빛으로만 겨우 보이는 어둠. 시드 983608 · https://www.magnific.com/app/creation/lJfTo8Ygv9 | — | 미확인 | 〃 | 2026-12-04 |
| `d/s3.webp` | 생성 이미지 | 기준을 `references`로. 요지: 이웃한 지붕 모서리를 잇는 가는 빛의 호 일곱, 닿는 곳에 작은 빛점. 시드 941213 · https://www.magnific.com/app/creation/TdPKgUwVNR | — | 미확인 | 〃 | 2026-12-04 |
| `d/s4.webp` | 생성 이미지 | s3을 `references`로. 요지: 가운데 옅은 푸른 탑의 옥상에서 가는 빛의 가닥이 솟아 부채처럼 퍼짐(뿌리 호박빛 → 끝 옅은 푸른빛). 시드 488936 · https://www.magnific.com/app/creation/huYJRkIvqL | — | 미확인 | 〃 | 2026-12-04 |
| `d/s5.webp` | 생성 이미지 | s3을 `references`로. 요지: 모든 모서리와 호가 남되 번짐 없이 낮은 밝기로 가라앉음. 시드 33414 · https://www.magnific.com/app/creation/mEn731PhJQ | — | 미확인 | 〃 | 2026-12-04 |

쓰지 않은 기준 후보 2장(같은 프롬프트, `count: 3`): 시드 485585 https://www.magnific.com/app/creation/3zjvHyeREY ,
시드 604907 https://www.magnific.com/app/creation/s7a0XKfl8e

## 휴대폰 세로 정지 렌더 (모델 GPT 2.6 · `mode: auto` · 9:16 · 2k → 1520×2688)

| 파일 | 종류 | 출처 | 저자 | 허가 | 가공 | 받은 날 |
|---|---|---|---|---|---|---|
| `m/s2.webp` | 생성 이미지 | 데스크톱 기준(`d/s2`)을 `references`로 세로 구도에 다시 짬: 구역은 높이의 45~80%, 너비의 가운데 4분의 3. 시드 800196 · https://www.magnific.com/app/creation/TdPKUECVNR | — | 미확인 | 위 공통 | 2026-12-04 |
| `m/s1.webp` | 생성 이미지 | `m/s2`를 `references`로, 선이 꺼진 어둠. 시드 149409 · https://www.magnific.com/app/creation/ks8Gp5f16B | — | 미확인 | 〃 | 2026-12-04 |
| `m/s3.webp` | 생성 이미지 | `m/s2`를 `references`로, 지붕을 잇는 호. 시드 461388 · https://www.magnific.com/app/creation/w4QpvwJ7EI | — | 미확인 | 〃 | 2026-12-04 |
| `m/s4.webp` | 생성 이미지 | `m/s3`을 `references`로, 가운데 탑에서 솟아 위쪽을 채우는 빛의 가닥. 시드 430935 · https://www.magnific.com/app/creation/Lwvc8KLswO | — | 미확인 | 〃 | 2026-12-04 |
| `m/s5.webp` | 생성 이미지 | `m/s3`을 `references`로, 가라앉은 선. 시드 401021 · https://www.magnific.com/app/creation/8aASidvIrU | — | 미확인 | 〃 | 2026-12-04 |

휴대폰 판에는 전환 영상이 없다. 전환은 코드로 그린 선의 경로를 마스크로 써서 다음 정지 렌더를 드러낸다(`plate.ts`).

## 데스크톱 전환 영상 (모델 Kling 2.5 · 5초 · 1080p(1912×1080) · 24fps 122프레임 · 시작·끝 프레임 지정 · 소리 없음)

| 파일 | 종류 | 출처 | 저자 | 허가 | 가공 | 받은 날 |
|---|---|---|---|---|---|---|
| `d/t1/000–042.webp` | 생성 영상의 프레임 열 | 시작 s1 → 끝 s2. 요지: 카메라 고정, 받침에서부터 모서리를 따라 빛의 선이 오르며 건물이 하나씩 켜짐, 바닥 반사도 함께. https://www.magnific.com/app/creation/eIijy8DdqL | — | 미확인 | 위 공통 | 2026-12-04 |
| `d/t2/000–058.webp` | 〃 | 시작 s2 → 끝 s3. 요지: 지붕 모서리에서 이웃 건물로 펜 획처럼 호가 자라 작은 빛점으로 닿음. https://www.magnific.com/app/creation/XmRs4hpBfo | — | 미확인 | 〃 | 2026-12-04 |
| `d/t3/000–050.webp` | 〃 | 시작 s3 → 끝 s4. **다시 만든 것.** 요지: 가운데 탑 옥상에서만 머리카락 굵기의 가닥이 곧게 솟아 퍼짐, 다른 곳은 움직이지 않음(부정 프롬프트: 굵은 띠, 빛 덩어리, 건물 안의 형체). https://www.magnific.com/app/creation/lJfThnbgv9 | — | 미확인 | 〃 | 2026-12-04 |
| `d/t4/000–060.webp` | 〃 | 시작 s4 → 끝 s5. 요지: 부채가 위로 흩어져 사라지고 모든 선이 낮은 밝기로 가라앉음. https://www.magnific.com/app/creation/jUhWBy9LD0 | — | 미확인 | 〃 | 2026-12-04 |

쓰지 않은 영상 1편: t3의 첫 판(https://www.magnific.com/app/creation/gOCVt4ISXO) — 띠가 왼쪽 건물에서 먼저 솟고 굵은 빛 덩어리로 휘감기며,
오른쪽 탑 안에 푸른 유령 같은 형체가 생겨 한 번 다시 만들었다.
