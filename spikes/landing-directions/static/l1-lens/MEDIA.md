# L1 미디어 출처

L1은 사진 여섯 장을 쓴다. 다섯 장은 S1의 파일을 원본 경로(`/s1-reality/media/…`)로 그대로 읽고(출처·가공은
`static/s1-reality/MEDIA.md`), 새로 구한 한 장만 `static/l1-lens/media/`(git 무시)에 둔다.
화면에는 구역마다 `Temporary stock · <저자>, <허가>`를 작게, 푸터에 여섯 장의 목록을 표시한다. 사진 속 건물·설비·도시는 betlab과 무관하다.

| 파일 | 구역 | 원본 | 저자 | 허가 |
|---|---|---|---|---|
| `/s1-reality/media/city-2400.webp`, `city-1400.webp` | 여는 장면, 합류·푸터 | S1 MEDIA.md 참조 | Kristoffer Trolle | CC BY 4.0, modified |
| `/s1-reality/media/pipes-2000.webp`, `pipes-1200.webp` | 재생에너지 네트워크 | S1 MEDIA.md 참조 | Jeremiah Buchanan | Pexels License |
| `/s1-reality/media/facade-2000.webp`, `facade-1200.webp` | 확률 예측·불확실성 | S1 MEDIA.md 참조 | Mathias Reding | Pexels License |
| `/s1-reality/media/heat-2000.webp`, `heat-1200.webp` | 엑서지 | S1 MEDIA.md 참조 | Kyle Miller | Pexels License |
| `/s1-reality/media/panel-2000.webp`, `panel-1200.webp` | 프로젝트·소프트웨어 | S1 MEDIA.md 참조 | Daniel Ponomarev | Pexels License |
| `towers-2000.webp` (116 KB), `towers-1200.webp` (58 KB) | ML 예측·제어 | "Holloway Circus at dusk" — https://commons.wikimedia.org/wiki/File:Holloway_Circus_at_dusk.jpg | Stephen JG | CC BY-SA 2.0 — 저작자 표시, 변경(축소·WebP 변환) 표시, 같은 조건 |

## 가공 (towers)

1. 위키미디어 공용 원본(3788×2685)을 받아 2000/1200px 폭으로 줄임(Lanczos). 색 보정 없음.
2. `cwebp -q 78 -m 6`.

## 화면에서의 처리

사진은 셰이더가 프레임에 맞춰 자르기만 하고(object-fit: cover와 같은 배치) 렌즈 밖에서는 손대지 않는다.
렌즈 안의 읽기(열 색, 윤곽선 X선, 예측 띠, 구조 선화, 열의 질)는 같은 사진의 밝기·소벨 윤곽에서 브라우저가 계산한다.
그 위의 벡터(배관 흐름, 예측 띠, 전이 연결, 엑서지 띠)와 수치는 설명용(`illustrative`)이며 데이터가 아니다.

## 같이 본 후보 (쓰지 않음)

위키미디어 공용 검색 "office buildings blue hour", "two office towers dusk" 등에서 34장(후보 시트는 레포 밖 작업 폴더).
More London 야경(Diliff, CC BY-SA 3.0)은 건물 사이 간격이 좁고 랜드마크 탑이 눈에 띄어 뺐다. ADAC 본사 사진은 상표가 보여 뺐다.
