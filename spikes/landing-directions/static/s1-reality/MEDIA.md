# S1 미디어 출처

파일은 `static/s1-reality/media/`에 있고 git이 무시한다. 다시 만들려면 아래 원본을 받아 같은 가공을 하면 된다
(스크립트: `~/scratch/betlab-site-design-2026-12-03/s1-work/scripts/grade.py`, `make-media.sh`, 레포 밖).
화면에는 구역마다 오른쪽 아래에 `Temporary stock · <저자>, <허가>`를, 푸터에 다섯 장의 목록을 작게 표시한다.
사진 속 건물·설비·도시는 betlab과 무관하다.

| 파일 | 구역 | 원본 | 저자 | 허가 |
|---|---|---|---|---|
| `city-2400.webp` (298 KB), `city-1400.webp` (146 KB) | 여는 장면 | Aerial view of Copenhagen Harbour at dusk (2020) — https://commons.wikimedia.org/wiki/File:Aerial_view_of_Copenhagen_Harbour_at_dusk_(2020).jpg (D2와 같은 사진, D2의 2400px 축소본에서 다시 가공) | Kristoffer Trolle | CC BY 4.0 — 저작자·변경 표시 필요, 화면에 `modified` |
| `pipes-2000.webp` (288 KB), `pipes-1200.webp` (115 KB) | 재생에너지 네트워크 | Pexels 8581897 "Close-up Photo of Steel Pipes" — https://www.pexels.com/photo/close-up-photo-of-steel-pipes-8581897/ | Jeremiah Buchanan | Pexels License |
| `facade-2000.webp` (220 KB), `facade-1200.webp` (72 KB) | 확률 예측·불확실성 | Pexels 9741490 "Blue Concrete Building with Glass Windows" — https://www.pexels.com/photo/blue-concrete-building-with-glass-windows-9741490/ | Mathias Reding | Pexels License |
| `panel-2000.webp` (209 KB), `panel-1200.webp` (57 KB) | ML 예측·제어 | Pexels 5532222 "Photo of a Control Panel" — https://www.pexels.com/photo/photo-of-a-control-panel-5532222/ | Daniel Ponomarev | Pexels License |
| `heat-2000.webp` (144 KB), `heat-1200.webp` (67 KB) | 엑서지 | Pexels 18335700 "View of a Nuclear Power Plant" (냉각탑과 증기, 송전 설비) — https://www.pexels.com/photo/view-of-a-nuclear-power-plant-18335700/ | Kyle Miller | Pexels License |

모든 파일 700 KB 이하. Pexels 저자명은 각 사진 페이지의 구조화 데이터(author)에서 읽었다(2026-12-03).
제어반 사진의 키릴 문자 표기는 점묘에서 읽히지 않는다. 상표가 두드러진 사진은 고르지 않았다.

## 가공 (다섯 장을 한 편으로 묶는 같은 색 보정)

1. Pexels CDN 2600px 폭으로 받음. 2000/1200px(여는 장면은 2400/1400px)로 줄임(Lanczos).
2. 공통 보정(`grade.py`): 밝기를 부드러운 S 곡선으로 누르고, 그 밝기로 잉크 남청 `#090d14` → 슬레이트 `#212e3c` →
   따뜻한 돌색 `#99856b` → 종이색 `#fbf0db`의 그라디언트 맵을 36 %(여는 장면 22 %) 섞음, 채도 0.88(여는 장면 0.95).
   구역 사진 넷은 노출 +0.05.
3. WebP q78, method 6.

화면에서는 셰이더가 프레임에 맞춰 자르고(1.04배 덮기), 점묘(지터 격자 3.6–4.4px 칸, 3–8px 점 + 흐린 원본 바탕)로 다시 그리고,
스크롤에 따라 점을 그림으로 옮긴다. 그림(네트워크·예측 띠·분포·전이·엑서지 띠)은 설명용이며 데이터가 아니다(`illustrative`).

## 같이 본 후보 (쓰지 않음)

후보 시트: `~/scratch/betlab-site-design-2026-12-03/s1-work/cand/*/sheet.jpg`, 점묘 시험 렌더: `s1-work/st-{a,b,c,d}.jpg`.

- 지붕 태양광 8783541(수직 항공, 패널 격자): 점묘에서 격자가 또렷하지만 위에서 내려다본 항공이라 규모(도시 항공)의 느낌이 강하고
  배관 사진만큼 "선이 곧 네트워크"로 이어지지 않았다. 7339349(주거 단지 지붕)도 같은 이유.
- 배관 17728782(파랑·노랑 배관 설비): 색이 강해 다섯 장 보정에서 튐. 상표 같은 표기도 일부.
- 입면 40431415(야간 사무 층), 40431416(야간 아파트): 완전한 밤이라 점묘에서 어둠이 대부분. 13076179(파란 유리 입면): 불빛이 없어 "창이 떨어진다"가 약함.
- 제어반 5532223(같은 저자, 노브 위주), 25819964(어두운 계기반): 빛나는 버튼이 적거나 거의 검정.
- 열 28447274(주황 하늘의 냉각탑): 한 가지 색이라 질(quality)의 색 변화가 묻힘. 3044470(해 뜨는 냉각탑): 해가 시간 서사로 읽힘.
  357440(밸브 휠): 증기·열의 느낌이 약함.
