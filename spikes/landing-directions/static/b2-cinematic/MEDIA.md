# 방향 B2 매체 기록

`media/`는 git이 무시한다. 아래 파일은 모두 한 원본 영상에서 잘라 가공한 것이다.
화면에는 "Temporary stock footage · Liuuu _61 / Pexels, Pexels License ↗"(원본 페이지 링크)를 작게 표시한다.

## 원본

| 항목 | 값 |
|---|---|
| 제목(Pexels) | Breathtaking Seoul Skyline at Sunset |
| 원본 페이지 | https://www.pexels.com/video/breathtaking-seoul-skyline-at-sunset-31964942/ |
| 저자 | Liuuu _61 (https://www.pexels.com/@liuuu-_61-2383408/) |
| 허가 | Pexels License (https://www.pexels.com/license/) — 무료 사용·가공 허용, 표시 의무 없음(표시는 함) |
| 원본 사양 | 1920×1080 H.264, 29.97 fps, 36.7 s, 17.3 MB. 고정 카메라 타임랩스(해 질 녘 → 불이 켜짐 → 밤) |
| 장소 | **확인 안 됨.** Pexels 제목·설명은 Seoul이라 하지만, 저자 소개가 "Chongqing, China"이고 미리보기 파일명도 Chongqing을 가리킨다. 화면에 도시 이름을 쓰지 않는다. |

## 파일

| 파일 | 크기 | 내용 |
|---|---|---|
| `media/hero-desktop.webm` | 2.1 MB | 1920×1080 VP9 CRF 32, 무음, 8.1 s 반복(페이지에서 0.7배속 ≈ 11.6 s) |
| `media/hero-desktop.mp4` | 2.2 MB | 같은 장면 H.264 CRF 25 |
| `media/hero-mobile.webm` | 0.6 MB | 608×1080 세로 잘라내기(x=520, 탑과 강이 들어오게), VP9 CRF 31 |
| `media/hero-mobile.mp4` | 0.7 MB | 같은 장면 H.264 CRF 24 |
| `media/hero-desktop-start.webp`, `hero-mobile-start.webp` | 100 KB, 29 KB | 영상 첫 프레임(푸른 시간). 흰 막 아래 포스터→영상 전환용 |
| `media/hero-desktop-poster.webp`, `hero-mobile-poster.webp` | 108 KB, 32 KB | 불이 켜진 프레임(반복 t=6.5 s, 원본 28.7 s). reduced motion 정지 장면 |

## 가공

1. **구간.** 원본 21.0–30.3 s(푸른 시간 → 다리·창에 불이 켜짐). 30.5 s 근처에 노출이 급변(전경 나무가 붉게 조명됨)해
   그 앞에서 끊었다. 소리 없음.
2. **이음매 없는 반복.** 몸통 22.2–30.3 s의 마지막 1.2 s를 머리 21.0–22.2 s로 디졸브 → 마지막 프레임 = 첫 프레임(8.1 s).
3. **등급(ffmpeg).** `eq=saturation=0.62:contrast=1.02:brightness=-0.02` +
   `colorbalance=rs=-0.04:gs=0.01:bs=0.03:rm=-0.02:gm=0.01:bm=0.01` — B의 "채도 낮춤·약간 차가운" 언어를 따르되 해 질 녘의
   따뜻한 지평선과 불빛은 남겼다. 글자용 어두운 막과 필름 그레인은 페이지 CSS에서 얹는다.
4. 스크립트: `~/scratch/betlab-site-design-2026-12-03/b-work/scripts/b2-encode.sh`(레포 밖).

## 같이 본 후보 (쓰지 않음)

- Pexels 검색 "seoul sunset", "korea apartment night", "apartment lights timelapse", "day to night timelapse city"에서
  약 30개를 원격 프레임 3장씩 떠서 비교(`~/scratch/betlab-site-design-2026-12-03/b-work/b2/prev-sheet.png`, `prev2-sheet.png`).
- 37522115 한강 다리 일몰 타임랩스(Jueon Kim, 서울 작가): 아름답지만 건물이 지평선에 작고 불이 거의 켜지지 않음.
- 39618231 등 서울 저녁 항공(4K): 큰 백화점 상표 간판이 화면을 차지, 드론 이동으로 HUD 고정이 어려움.
- 38259256·38259259 한국 아파트 단지 항공(4K, 일몰): 한국다운 건조환경이지만 불이 켜지는 순간이 없음.
- 32086385·35738744·9431584 밤 아파트 창: 차분하지만 "불이 켜지는" 사건이 없고 도시 규모가 작음.
- 위키미디어 공용 영상 검색(서울 야경·도시 타임랩스): 쓸 만한 해 질 녘 도시 타임랩스가 거의 없음.
