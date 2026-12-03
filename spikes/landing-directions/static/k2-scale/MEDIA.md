# K2 매체 기록

`media/`는 git이 무시한다. 다섯 장 모두 아래 원본에서 받아 같은 색 보정을 거쳤다. 화면에는 무대 오른쪽 아래와 푸터에
"Temporary stock · Pexels License & NASA (public domain), recoloured"와 이 파일로 가는 링크를 작게 표시한다.
사진 속 건물·장소(광주 제외)는 betlab과 무관하고, 장면 사이의 포함 관계(이 창이 저 외벽에 있다 등)는 연출이다.

| 파일 | 장면 | 원본 | 저자 | 허가 |
|---|---|---|---|---|
| `room-2400.webp` (125 KB), `room-1400.webp` (56 KB) | 방 · 1 m | Pexels 15986445 "A window and a radiator in an abandoned building" — https://www.pexels.com/photo/a-window-and-a-radiator-in-an-abandoned-building-15986445/ | Jana Al Mubaslat (Pexels) | Pexels License (https://www.pexels.com/license/) |
| `building-2400.webp` (262 KB), `building-1400.webp` (123 KB) | 건물 · 10 m | Pexels 9717792 "Brown concrete building" (베를린 아파트 외벽) — https://www.pexels.com/photo/brown-concrete-building-9717792/ | Gerrit Wilcke (Pexels) | Pexels License |
| `block-2400.webp` (405 KB), `block-1400.webp` (160 KB) | 단지 · 100 m | Pexels 28513670 "Modern high-rise buildings in urban landscape" — https://www.pexels.com/photo/modern-high-rise-buildings-in-urban-landscape-28513670/ | Fabrice Büsching (Pexels) | Pexels License |
| `district-2400.webp` (395 KB), `district-1400.webp` (190 KB) | 동네 · 1 km | Pexels 34949167 "Modern residential buildings in Poznań cityscape" — https://www.pexels.com/photo/modern-residential-buildings-in-poznan-cityscape-34949167/ | Jakub Zerdzicki (Pexels) | Pexels License |
| `city-2400.webp` (412 KB), `city-1400.webp` (195 KB) | 도시 · 10 km | NASA ISS014-E-15258 (2007-02-26) "Kwangju, South Korea" — https://images.nasa.gov/details/iss014e15258 | ISS Expedition 14 승무원, NASA JSC | NASA 이미지 — 퍼블릭 도메인(NASA 표시·보증 암시 금지 조건) |

Pexels 저자명은 각 사진 페이지의 구조화 데이터(author)에서 읽었다(2026-12-03). Pexels License는 표시 의무가 없지만 적어 둔다.

## 가공 (모든 장 같은 방식)

스크립트: `~/scratch/betlab-site-design-2026-12-03/k2-work/scripts/grade.py`, `make-media.sh`(레포 밖).

1. 받기: Pexels CDN 2600px 폭, NASA 원본(3032×2064). NASA 사진은 아래 3.5%(필름 번호 띠)를 잘랐다.
   단지 사진(28513670)의 먼 물류 창고 벽에 있던 회사 상표 글자 여섯 곳(FIEGE·DSV 등, 화면에서 수십 px)은 좌우 벽 픽셀을
   가로로 이어 칠해 지웠다(`--blur` 사각형, make-media.sh).
2. 2400px·1400px로 줄임(Lanczos).
3. 한 가지 색 보정: 밝기에 따라 남청 `#0d1720` → 청회 `#213f4a` → 세이지 `#78877f` → 모래 `#e3bd8f` → `#fff0cc`로 칠한
   그라디언트 맵 60% + 원색(채도 0.9, 광주는 1.2) 40%, 부드러운 S 곡선. 노출 +0.04(광주 +0.10).
4. WebP q76. 장당 400 KB 이하.

화면에서는 셰이더가 고운 그레인과 약한 비네트, 확대 구간의 점 그리기, 이전 장면의 점 흩어짐을 더한다. 장면 위의 선 그림(예측선·분포·
네트워크·흐름)은 설명용이며 데이터가 아니다.

## 같이 본 후보 (쓰지 않음)

후보 시트: `~/scratch/betlab-site-design-2026-12-03/k2-work/cand/*/sheet.jpg`.

- 방: Pexels "radiator window" 24장. 19899044(밝은 침실 창 + 방열기)·8092165(거실)는 깔끔하지만 장면이 평평해 첫 화면의 깊이가 없다.
  15988457(전시장 큰 창 셋)은 밖이 밤이라 시간 전환처럼 읽힐 수 있어 뺐다.
- 건물: "building facade windows grid" 24장. 22707200(흰 타일 격자)은 색이 차갑고 창이 작아 방 사진과 이어지지 않았다.
- 단지: "aerial view campus buildings", "apartment building aerial trees" 48장. 34450813·4749670은 하늘이 파랗고 채도가 높아 보정 뒤에도 튀었다.
- 동네: "drone aerial city district", "aerial top down residential blocks" 48장. 40444838(알레포)은 분쟁 지역 연상, 9521466(수직 항공)은
  다음 장면(우주정거장)과 시점이 같아 줌의 "높아지는" 느낌이 약했다.
- 도시: NASA 이미지 검색 "Seoul", "Gwangju", "Tokyo" 등 30장. 서울(iss072e757318)을 포함한 대부분이 야간 사진이라 낮밤 전환이 되므로 뺐다.
  광주 주간 사진이 betlab의 도시라 골랐다.
- Wikimedia 공용 "radiator window room interior"는 역사 건물 기록 사진뿐이라 쓰지 않았다. Openverse API는 인증을 요구해 쓰지 못했다.
