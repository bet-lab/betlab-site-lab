# 방향 D2 미디어 출처

파일은 `static/d2-nature/media/`에 있고 git이 무시한다. 다시 받으려면 아래 원본에서 받아 같은 가공을 하면 된다.
화면 오른쪽 아래에 `Temporary stock image · K. Trolle, CC BY 4.0, modified`를 표시한다. 사진 속 건물·도시는 betlab과 무관하다.

| 파일 | 크기 | 용량 |
|---|---|---|
| `media/copenhagen-dusk-2400.webp` | 2400×1598 | 332 KB (데스크톱) |
| `media/copenhagen-dusk-1400.webp` | 1400×932 | 142 KB (휴대폰·WebGL 없는 환경의 정지 대체) |

- **원본 제목**: Aerial view of Copenhagen Harbour at dusk (2020)
- **원본 페이지**: https://commons.wikimedia.org/wiki/File:Aerial_view_of_Copenhagen_Harbour_at_dusk_(2020).jpg
- **저자**: Kristoffer Trolle (본인 작품, DJI Mavic 2 Pro 드론)
- **허가**: CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/) — 저작자 표시와 변경 사실 표시가 필요하다. 화면 표기에 `modified`를 넣었다.
- **촬영**: 2020-02-13, 코펜하겐 항구의 해 질 녘(블루 아워). 불 켜진 사무·주거 건물, 물에 비친 불빛, 보행자 다리.
- **받은 것**: 공용 API가 내준 3840×2558 축소본(원본 5464×3640).
- **가공**: `sips -Z 2400`/`-Z 1400`로 축소, `cwebp -q 78`/`-q 80 -m 6`로 WebP 변환. 파일 자체는 자르거나 색을 바꾸지 않았다.
  화면에서는 셰이더가 자르기·확대(데스크톱 1.15배, 휴대폰 1.08배 + 세로로 자름), 점묘화(3–8px 불규칙 점 + 흐린 원본 바탕),
  약한 대비 보정과 밝은 부분의 따뜻한 기운, 그리고 스크롤에 따라 점들을 빛의 흐름으로 재배치하는 변형을 더한다.
