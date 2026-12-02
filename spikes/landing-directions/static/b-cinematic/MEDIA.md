# 방향 B 매체 기록

`media/`는 git이 무시한다. 아래 파일은 모두 한 원본 영상에서 잘라 가공한 것이다.
화면에는 "Temporary stock footage — UC Berkeley, CC BY 3.0 ↗"(원본 페이지 링크)를 작게 표시한다.

## 원본

| 항목 | 값 |
|---|---|
| 제목 | Can Berkeley go "geothermal" – UC Berkeley drills 400-foot borehole to explore geothermal heating on campus |
| 원본 페이지 | https://commons.wikimedia.org/wiki/File:Can_Berkeley_go_%22geothermal%22_%E2%80%93_UC_Berkeley_drills_400-foot_borehole_to_explore_geothermal_heating_on_campus.webm |
| 저자 | UC Berkeley |
| 허가 | CC BY 3.0 (https://creativecommons.org/licenses/by/3.0) |
| 원본 사양 | 1920×1080 VP9 webm, 23.976 fps, 301 s, 54.9 MB (2022-03-30) |

## 파일

| 파일 | 크기 | 내용 |
|---|---|---|
| `media/hero-desktop.webm` | 2.9 MB | 1920×1080 VP9 CRF 40, 무음, 12.1 s 반복 |
| `media/hero-desktop.mp4` | 6.2 MB | 같은 장면 H.264 CRF 29(webm 미지원 브라우저용) |
| `media/hero-mobile.webm` | 1.4 MB | 608×1080 세로 잘라내기, VP9 CRF 36 |
| `media/hero-mobile.mp4` | 2.4 MB | 같은 장면 H.264 CRF 26 |
| `media/hero-desktop-start.webp`, `hero-mobile-start.webp` | 320 KB, 100 KB | 영상이 처음 재생하는 프레임(반복 t=10.05 s). 흰 막 아래 포스터→영상 전환용 |
| `media/hero-desktop-poster.webp`, `hero-mobile-poster.webp` | 294 KB, 90 KB | 자리 잡은 첫 장면(반복 t=2.4 s, 원본 13.0 s). reduced motion 정지 장면 |

## 가공 (변경 사항 — CC BY 표시 의무)

1. **잘라 붙이기.** 원본 초: A 시추 장비 전경 8.05–14.60(앞 2.5 s는 아래로 틸트), D 장비 근접 틸트 286.0–291.2
   (끝 로고가 들어오기 전), B 굴착 시료를 봉투에 담는 손 181.55–183.40(작업자 머리가 화면에 들어오기 전).
   순서 A2(10.6–14.6) → D → B → A1(8.05–10.6), 0.5 s 디졸브. A1 끝(10.6 s)이 A2 첫 프레임이라 반복 이음매는
   같은 숏이 이어지는 것이고 끊김이 없다. 소리는 뺐다.
2. **얼굴·상표 회피.** 클로즈업으로 얼굴이 보이는 구간(인터뷰, B의 183.5 s 이후, 장갑 상표가 크게 보이는 185–188 s
   클로즈업)은 쓰지 않았다. 전경의 작업자는 멀리 있고 뒤나 옆을 보고 있다.
3. **등급(ffmpeg).** `eq=saturation=0.38:contrast=0.99:brightness=-0.01:gamma=1.02` +
   `colorbalance=rs=-0.05:gs=0.02:bs=0.03:rm=-0.04:gm=0.02:rh=-0.03:gh=0.01:bh=0.02` — 채도를 낮추고 약간 차가운
   회녹색. 글자용 어두운 막과 필름 그레인은 페이지 CSS에서 얹는다(파일에 굽지 않음).
4. **세로 잘라내기(휴대폰).** 608×1080, 숏 A·D는 x=800, 숏 B는 x=760에서 자름(시추 마스트와 작업자가 들어오게).
5. 스크립트: `~/scratch/betlab-site-design-2026-12-03/b-work/scripts/encode.sh`, `encode2.sh`, `posters.sh`(레포 밖).

## 같이 본 후보 (쓰지 않음)

- Openverse(Flickr·위키미디어 CC/PD) 정지 사진 약 50장: 가정용 지중열 시추(Bryn Pinzgauer, geologicboreholes, CC BY 2.0),
  St. Gallen 심부 지열 시추(Kecko, CC BY 2.0), Iceland Drilling 제어반(ThinkGeoEnergy, CC BY 2.0), Oak Ridge 지열 히트펌프
  시험장(CC BY 2.0), 지역난방 배관(DS Pugh, CC BY-SA 2.0) 등. 대부분 1024 px 이하이거나 흐린 하늘·평평한 구도라 전면 첫
  화면에 약했다. 연락 시트: `~/scratch/betlab-site-design-2026-12-03/b-work/photo-sheet.png`.
- 위키미디어 공용 영상: South32 Hermosa 탐사 시추(CC BY-SA 4.0, 광산 탐사라 주제가 다름), 관정 굴착 먼지(물 우물),
  ARD "Looptechnik"(세로 해설 영상, 자막). 같은 Berkeley 영상의 증기 배관 기계실(85–92 s)도 봤으나 화석 증기 설비라 제외.
