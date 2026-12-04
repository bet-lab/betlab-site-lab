# F1 v2 — 흐름선, 내용을 걷어낸 랜딩 (`/f1-flow-v2/`)

F1(`/f1-flow/`, `notes/f1-flow.md`)의 6차 수정판. 원본 코드는 그대로 두고 `src/lib/f1-flow-v2/`, `src/routes/f1-flow-v2/`로 복사해 고쳤다.
판단 기준은 디자인 완성도와 임팩트 둘뿐이다(6차 판정: "디자인을 망치는 내용적 앵커링을 전부 걷어내고"). reference lock·색·서체는 F1과 같다.

## 무엇을 잘랐나

- 연구 주제 넷을 차례로 설명하던 구역(네 물길 목차, 관망, 예보 부채꼴의 p10/p90 주석, 전이학습 네트워크, 엑서지 띠)과 그 주석·캡션·최근 논문 칸.
- 소프트웨어 카드, 프로젝트 placeholder, 논문 표, 내비의 Projects/Software/Publications.
- 숫자 전부(그림 속 수치·`illustrative` 표시가 필요한 값이 없어짐). 주석 레이어(`Marks.svelte`)도 지움.
- 결과: F1 데스크톱 약 12.2화면 → 약 5.7화면, 휴대폰 약 15화면 → 약 5.5화면.

## 무엇을 올렸나

- **사진 장면을 더 오래, 더 잘.** 첫 사진(코펜하겐 항구)은 스크롤 약 1.1화면 동안 어둡게 가라앉지 않고 100%로 남는다. 대신 그 사이 선이 네 무리로
  차례로 늘어나(0.3화면마다 한 무리) 사진을 점점 더 "읽는다". 사진은 천천히 1.05배까지 다가간다.
- **둘째 사진**(S1의 배관 사진, `/s1-reality/media/pipes-*.webp` 원본 경로)이 첫 사진 위로 겹쳐 들어오고, 선이 배관을 따라 ember 색으로 흐른다.
  은색 선은 배관의 은빛 반사와 겹쳐 보이지 않아 이 장면만 ember로 바꿨다.
- **하늘의 비 같은 사선 제거.** 흐름장의 세기를 최댓값이 아니라 96번째 백분위로 정규화하고, 구조가 약한 곳(세기 < 0.16)에서는 선을 심지 않으며
  선이 그런 곳에 4걸음 이상 들어가면 끊는다. 하늘·잔잔한 물에는 선이 없다.
- **전환 한가운데의 엉킴 제거.** 두 가지로 나눴다.
  1. 모양이 무관한 장면 사이(사진→사진, 사진→추상)는 보간하지 않고 선마다 제 순간에 옛 길에서 사라지고 새 길에 나타나는 교차 페이드(`Scene.fade`).
  2. 추상 장면끼리(묶임→부채꼴→문)는 모든 선에 같은 순위 r을 주고 경로 어디서나 위아래 순서를 지키게 지었다. 순서를 지키는 두 모양의 보간도 순서를
     지키므로 다시 길을 잡는 동안 선이 서로 건너지 않는다.
- **큰 움직임 세 개**: 한 줄기로 묶임 → 그 줄기가 화면 높이 전체로 갈라짐 → 다시 한곳으로 모여 두 문(Research, Join betlab)의 밑줄이 됨.
- 문은 sticky라 끝 무렵 제자리에 서 있고, 선이 모이는 점과 밑줄이 그 자리에 정확히 맞는다(전 버전처럼 글자를 가로지르지 않음).
- 장면마다 글 한 줄은 그 장면과 함께 나타나고 사라진다(다음 장면의 글과 겹치지 않음).
- Safari 수정(조정자 35afd7f, `o = vec4(pal(vC) * a, a)`)을 그대로 이었다. 새로 쓴 캔버스 출력도 모두 이 프리멀티플라이 색이다.

## 장면 (지은 그대로, 데스크톱 화면 수)

| 장면 | 범위 | 움직이는 것 | 글 |
|---|---|---|---|
| 1 항구 | 0–1.5 (전환 0.88–1.28) | 또렷한 사진 위 흐름선이 다리·물가·돔·건물 모서리를 따라 흐름, 0.3화면마다 한 무리씩 늘어남, 사진이 천천히 다가옴 | 여는 문장 + 연구실 이름·소속 |
| 2 배관 | 1.5–2.75 | 배관 사진이 항구 위로 겹쳐 들어옴, ember 선이 관을 따라 흐름 | "We trace it through pipes, walls and rooms." |
| 3 묶임 → 부채꼴 | 2.75–4.0 | 선이 사진을 떠나 화면 왼쪽 전체에서 한 줄기로 모임 → 스크롤로 그 줄기가 오른쪽에서 화면 높이 전체로 갈라짐(가운데는 따뜻하고 바깥 가닥은 식음) | "We forecast where it goes next." |
| 4 문 | 4.0–5.6 + 푸터 | 부채꼴이 다시 오므라들어 두 문 왼쪽의 한 점으로 모이고, 위 절반은 Research, 아래 절반은 Join betlab의 밑줄이 됨 | "And make it go further." + 두 문 |

## 확인한 것

- `pnpm check` 0 errors 0 warnings, `pnpm build` 성공(조정자 media 폴더는 빌드 동안만 링크, `static/k/media/f1-flow-v2.*` 자리 채움은 빌드 동안만 두고 지움).
- svelte-autofixer: `.svelte` 셋 모두 issues 없음(+page는 `bind:this` → attachment 제안만).
- 프레임 간격(헤드리스, 휠로 끝까지): 1440×900 p95 16.7ms, 390×844 p95 16.7ms, 콘솔 오류 없음.
- Chromium·WebKit 대조(`engine-probe.mjs`, 같은 4위치): 네 장면 모두 WebKit에서 선이 같은 밝기로 보임, 오류·경고 없음.
- 줄임 동작: 고정 레이어 없음, 사진 두 장(정지) + 묶임·부채꼴 정지 그림 + 문.

## 남은 문제

- 배관 장면에서 선이 관을 정확히 따라 흐르는 만큼 사진의 은빛 반사에 일부 묻힌다(ember로 바꿔 대부분 해결).
- 첫 사진의 소속 줄(모노 글자)이 선 위에서 작게 읽힌다 — 바닥 그라디언트로만 받친다.
- 실제 Safari(데스크톱·iOS) 기기에서는 보지 못했다. Playwright WebKit으로만 대조.

## 화면에서 제작 메모를 걷은 뒤(2026-12-04)

지운 문구(어디 · 전 → 후):

- 첫 사진 위 크레딧(`+page.svelte`): `Temporary stock · K. Trolle, CC BY 4.0, modified` → `Photograph: K. Trolle, CC BY 4.0, modified`. CC BY 4.0은 저작자 표시가 의무라 표시는 콘텐츠로 남기고 "임시 스톡" 말만 뺐다.
- 둘째 사진 위 크레딧: `Temporary stock · J. Buchanan, Pexels` → 삭제(Pexels 라이선스는 표기 의무가 없다. 요소와 투명도를 바꾸던 코드도 삭제).
- 푸터 작은 줄: `Photographs: K. Trolle (CC BY 4.0, modified), J. Buchanan (Pexels). Temporary stock, unrelated to betlab.` → `Photograph: K. Trolle (CC BY 4.0, modified).`
- `<title>`: `betlab · F1 v2 · Flow lines` → `betlab — Building Energy Technology lab`. 설명 메타: `Direction study F1 v2 for the betlab landing page: …` → 연구실 이름·소속 문장.
- `SpikeBadge`(`F1 v2`) → import와 사용 삭제.

실제 사이트 전에 바꿀 것:

- 임시 매체: 첫 사진(K. Trolle, CC BY 4.0, 편집본 — 항구 사진), 둘째 사진(J. Buchanan, Pexels — 파이프 사진). 파일은 `static/d2-nature/media/`와 `static/s1-reality/media/`에서 가져온다(출처 기록은 각 폴더의 MEDIA.md). 실제 사이트에서는 연구실 자체 사진으로 바꾸고, 바꾸면 첫 사진의 CC BY 크레딧도 함께 뺀다.
- 지어낸 값: 없음(흐름선은 사진 밝기에서 만든 도형이다).
