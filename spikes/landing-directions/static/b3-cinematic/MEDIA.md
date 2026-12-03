# 방향 B3 매체 기록

`media/`는 git이 무시한다. 새 영상 다섯 개는 모두 Pexels License(무료 사용·가공 허용, 표시 의무 없음 — 표시는 함)이고,
1차 B의 시추 영상은 원본 경로(`/b-cinematic/media/…`, UC Berkeley, CC BY 3.0 — `static/b-cinematic/MEDIA.md`)로 읽는다.
화면에는 장면마다 "Temporary stock · 저자 · annotations illustrative"(원본 페이지 링크)를 작게 표시한다.

## 원본

| 장면 | Pexels 번호 · 제목 | 저자 | 원본 사양 | 카메라 |
|---|---|---|---|---|
| 여는 장면 `city` | 6429643 · Aerial Footage Of Urban Area In Nashville — https://www.pexels.com/video/aerial-footage-of-urban-area-in-nashville-6429643/ | Kelly (pexels.com/@kelly) | 3840×2160 24 fps 23.0 s | 드론 전진(10 s에 약 1.4배) → 점 추적 |
| 네트워크 `pipes` | 10095265 · Video of a Abandoned Factory — https://www.pexels.com/video/video-of-a-abandoned-factory-10095265/ | Teo Doulke (pexels.com/@teo-doulke-124360168) | 3840×2160 30 fps 24.6 s | 드론이 배관 홀 안으로 천천히 전진 → 점 추적 |
| 확률 예측 `facade` | 35534549 · Snowfall Against Modern Architecture — https://www.pexels.com/video/snowfall-against-modern-architecture-35534549/ | Nuray (pexels.com/@nuraynuna) | 1920×1080 60 fps 16.3 s | 거의 고정(10 s에 8 px) |
| ML `roofs` | 4687102 · Drone — https://www.pexels.com/video/drone-4687102/ | Kelly (pexels.com/@kelly) | 3840×2160 24 fps 20.5 s | 수직 항공, 거의 고정(6 px) |
| 엑서지 `steam` | 4783865 · Smoke Coming Out of Chimney — https://www.pexels.com/video/smoke-coming-out-of-chimney-4783865/ | Mike M (pexels.com/@michaelm1755) | 2560×1440 30 fps 6.2 s | 고정 |

(움직임은 OpenCV ORB 아핀 추정, 1280 폭 기준.)

## 파일

| 파일 | 크기 | 내용 |
|---|---|---|
| `media/city.webm` / `.mp4` | 1.2 MB / 0.9 MB | 원본 1.0–10.0 s(9 s) + 끝 1 s를 머리 0–1 s로 디졸브, VP9 CRF 36 / H.264 CRF 28 |
| `media/pipes.webm` / `.mp4` | 1.1 MB / 1.0 MB | 원본 5.0–15.0 s(10 s) + 디졸브(머리 4–5 s) |
| `media/facade.webm` / `.mp4` | 2.8 MB / 3.4 MB | 원본 1.5–11.5 s + 디졸브. 눈송이 때문에 CRF로는 11 MB → 비트레이트 고정(VP9 2.6 Mb/s, H.264 2.7 Mb/s) |
| `media/roofs.webm` / `.mp4` | 1.0 MB / 0.9 MB | 원본 1.5–11.5 s + 디졸브 |
| `media/steam.webm` / `.mp4` | 0.7 MB / 0.5 MB | 원본 1.0–6.1 s(5.1 s) + 디졸브 |
| `media/<id>-start.webp` | 57–142 KB | 고리의 첫 프레임(영상이 뜨기 전 포스터) |
| `media/<id>-poster.webp` | 55–142 KB | 대표 프레임(reduced motion 정지 장면): city 4 s, pipes 5 s, facade 3 s, roofs 3 s, steam 1.5 s |

## 가공

1. 모두 1280×720, 30 fps, 무음으로 다시 인코딩. 고리 이음매는 끝 1 s를 머리 1 s로 디졸브(마지막 프레임 = 첫 프레임).
2. 등급(ffmpeg): `eq=saturation=0.55:contrast=1.03:brightness=-0.015` +
   `colorbalance=rs=-0.04:gs=0.01:bs=0.03:rm=-0.03:gm=0.01:bm=0.02` — B의 "채도 낮춤·약간 차가운" 언어. 글자용 어두운 막과 그레인은 페이지 CSS.
3. 점 추적: city 4점, pipes 9점(공급 배관 줄 5, 환수 줄 4)을 피라미드 Lucas–Kanade(5×5 격자 중앙값)로 추적해 0.1 s 간격으로
   `src/lib/b3-cinematic/track.ts`에 넣었다. pipes는 디졸브 1 s 동안 점을 머리 위치로 보간한다.
4. 스크립트(레포 밖): `~/scratch/betlab-site-design-2026-12-03/b3-work/scripts/` — `encode.sh`, `track.py`, `trackdraw.py`, `gen-track.py`,
   `motion.py`, `peek.sh`·`strip.sh`(후보 미리보기), `dl.sh`.

## 얼굴·상표

- 여는 장면 드론 컷에 호텔·회사 이름 간판이 작게 보인다(720p에서 몇 픽셀 높이). 실제 사이트용으로는 간판 없는 컷이나 직접 찍은 광주 영상으로 바꿔야 한다.
- 사람 얼굴이 크게 나오는 컷은 없다. 1차 시추 영상의 작업자는 멀리 있거나 옆·뒤를 본다.

## 같이 본 후보 (쓰지 않음)

Pexels 검색 "district heating pipes", "solar panels rooftop aerial", "glass facade office building", "city aerial buildings static",
"boiler room pipes", "steam pipe industrial"에서 93개를 원격 프레임 한 장씩 떠서 비교(`b3-work/search/peek-sheet.png`),
17개는 네 장씩(`b3-work/strips-sheet.png`).

- 30243440·30243443·30243446(흑백 배관 기계실): 아름답지만 카메라가 계속 돌고 기울어 추적이 불안정.
- 36064039(불 켜진 창 입면): 세로 영상, 해 질 녘 → 밤이라 시간 서사에 가까움.
- 36244258(뉴욕 도로 김): 신호등·일방통행 표지판 글자가 크다.
- 4166524(붉은 굴뚝 김): 원본이 480p.
- 35288082(타워 사이 드론): 회전이 커서 주석이 붙을 사물이 계속 바뀜.
- 9790190 등 지붕 태양광 항공: 네트워크 장면 후보였으나 "배관을 따라 달리는 선"에는 배관 홀이 더 또렷했다.
