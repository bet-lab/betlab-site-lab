# 방향 B3 v2 매체 기록

`media/`는 git이 무시한다. 컷은 셋이다. 새 컷은 여는 장면 하나이고, 두 장면 컷은 B3의 것을 원본 경로(`/b3-cinematic/media/…`,
출처는 `static/b3-cinematic/MEDIA.md`)로 읽는다. 세 컷 모두 같은 등급으로 묶었다. 화면에는 장면마다
"Temporary stock · 저자 · annotations illustrative"(원본 페이지 링크)를 작게 표시한다.

## 새 컷

| 항목 | 값 |
|---|---|
| 제목 | Bangkok Drone Video (Pexels 16919716) |
| 원본 페이지 | https://www.pexels.com/video/bangkok-drone-video-16919716/ |
| 저자 | Trent Kloter (pexels.com/@trent-kloter-572784844) |
| 허가 | Pexels License (무료 사용·가공 허용, 표시 의무 없음 — 표시는 함) |
| 원본 사양 | 3840×2160, 29.97 fps, 19.1 s. 흐린 날 고층 주거지 위를 천천히 옆으로 도는 드론 |
| 간판·상표 | 720p에서 읽히는 간판 없음(B3의 내슈빌 컷은 호텔·회사 간판 때문에 뺐다) |

## 파일

| 파일 | 크기 | 내용 |
|---|---|---|
| `media/city.webm` | 3.2 MB | VP9 2-pass 1.4 Mb/s, 1280×720, 30 fps, 18 s 반복 |
| `media/city.mp4` | 3.4 MB | H.264 1.6 Mb/s (webm 미지원 브라우저용) |
| `media/city-start.webp` | 182 KB | 반복의 첫 프레임(영상이 뜨기 전 포스터) |
| `media/city-poster.webp` | 176 KB | 반복 4.5 s 프레임(reduced motion 정지 장면) |

## 가공

1. **이음매 없는 반복(핑퐁).** 원본 2.0–10.0 s(8 s)를 반복 시간 u에서 원본 2 + 4·(1 − cos(2πu/18)) s로 재생하도록 프레임을 다시 뽑았다.
   카메라가 끝까지 갔다가 천천히 멈춰 돌아오므로 마지막 프레임 = 첫 프레임이고 디졸브가 없다. B3의 문제(반복 끝 1초 디졸브 동안
   주석이 미끄러짐)를 없애려고 고른 방식이다. 거꾸로 도는 구간에서 구름과 차가 거꾸로 움직이지만 이 거리에서는 거의 읽히지 않는다.
2. **점 추적.** 탑 넷을 원본 시간 2.0–10.0 s에서 피라미드 Lucas–Kanade(5×5 격자 중앙값)로 0.1 s 간격 추적 → `src/lib/b3-cinematic-v2/track.ts`.
   페이지는 같은 cos 사상으로 추적값을 읽으므로 라벨이 반복 내내 탑에 붙어 있다.
3. **등급.** B3와 같은 `eq=saturation=0.55:contrast=1.03:brightness=-0.015` +
   `colorbalance=rs=-0.04:gs=0.01:bs=0.03:rm=-0.03:gm=0.01:bm=0.02` — 세 컷이 한 편으로 보이게.
4. 스크립트(레포 밖): `~/scratch/betlab-site-design-2026-12-03/b3v2-work/scripts/pingpong.py`, `encode.sh`,
   `~/scratch/betlab-site-design-2026-12-03/b3-work/scripts/track.py`.

## 같이 본 후보 (쓰지 않음)

Pexels 검색 6개("modern building facade", "building exterior windows", "aerial view city skyline", "drone shot of city buildings",
"cooling tower steam", "rooftop aerial")에서 95개를 한 장씩, 8개를 네 장씩 봤다(`b3v2-work/search/peek-sheet.png`, `b3v2-work/strips-sheet.png`).

- 7316615(유리 띠 입면): 반듯하지만 드론이 8초에 약 230px 올라가고, 입면이 반복 무늬라 특징점이 한 층씩 어긋나 흔들림 보정이 실패했다.
- 19722972(타일 입면 두 동): 두 건물 사이 시차 때문에 하나의 변환으로 보정되지 않았다.
- 36498924(옥상 냉각탑과 김): 건물 에너지 장면으로 가장 맞았지만 카메라가 크게 옆으로 흐르고, 반복하려면 김이 거꾸로 흐른다. 그래서 B3의 굴뚝 컷(고정 카메라)을 유지했다.
- 37165732·6429650(도심 사선 항공): 이동이 커서 주석이 붙을 사물이 바뀌고, 간판이 작게 보인다.
- 흔들림 보정 스크립트는 `b3v2-work/scripts/stabilize.py`에 남겼다(위 실패 기록과 함께).
