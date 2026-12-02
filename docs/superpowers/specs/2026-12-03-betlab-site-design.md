# betlab 홈페이지 설계 (진행 중)

2026-12-03 기준. 호스팅·프레임워크·메뉴는 정했고, 디자인 방향과 레이아웃이 남았다.
남은 단계를 마치면 이 문서를 완성본으로 고쳐 승인받은 뒤 구현 계획으로 넘어간다.

## 왜 새로 만드는가

- 지금 홈페이지(`https://betlab.oopy.io`, Notion을 Oopy로 게시)는 정보를 나열할 뿐이라 연구실의 기술력이 드러나지 않는다.
- 목표는 움직임이 있고 기술 중심인 **테크 기업 수준의 메인 페이지**다. 기술적으로 완성도가 높고(성능·접근성) 보는 재미가 있어야 한다.
- 한국어와 영어를 자유롭게 오간다.
- 지금 사이트는 **내용만** 참고한다. 구성과 디자인은 그것에 기대지 않고 새로 짠다.

## 정한 것

### 호스팅과 주소

- GitHub Pages. 이 리포(`bet-lab/bet-lab.github.io`, 공개, org 대표 사이트)에서 `https://bet-lab.github.io/`로 게시한다.
- 자체 도메인은 사서 연결하기로 했고, 이름은 나중에 정한다. 도메인을 걸면 같은 org의 프로젝트 문서(`/TMHP` 등)도 기본으로 그 도메인 아래로 옮겨진다.
- `betlab.github.io`는 쓸 수 없다. GitHub 이름 `betlab`을 다른 개인 계정이 쓰고 있고, GitHub은 활동이 없다는 이유로 이름을 넘겨주지 않는다.
- 이 이름의 리포는 Pages를 끌 수 없어서, 게시 방식을 GitHub Actions 배포로 두었다. 배포 워크플로가 생기기 전까지 사이트는 404다.

### 프레임워크와 스택

**SvelteKit(Svelte 5)으로 만들고 전 페이지를 정적으로 출력한다.** 같은 소유의 dartwork.io와 같은 구성이라, 거기서 이미 푼 한·영 전환과 콘텐츠 구성을 가져온다. 디자인은 가져오지 않는다.

| 영역 | 정한 것 |
|---|---|
| 뼈대 | SvelteKit 2 + Svelte 5 + TypeScript, `adapter-static`, 전 페이지 prerender |
| 한·영 | Paraglide. 언어는 주소 → 쿠키 순으로 정하고 고른 언어를 쿠키로 기억한다. 첫 방문 자동 이동은 하지 않는다 |
| 콘텐츠 | mdsvex(연구·프로젝트·소식·블로그 글, 수식 KaTeX·코드 강조), YAML(구성원·프로젝트 정보). 논문은 PI CV의 실적 데이터(`works.toml`)에서 만든다 |
| 스타일 | Tailwind CSS 4 + CSS 변수 디자인 토큰 |
| 움직임 | Svelte transition·Tween, GSAP ScrollTrigger, Lenis, Three.js(필요하면 Threlte), D3 |
| 검사 | `svelte-check`, `svelte-autofixer`(공식 Svelte MCP), Playwright 화면 시험, Lighthouse, `prefers-reduced-motion` 대응 |
| 배포 | GitHub Actions 호스트 러너 → GitHub Pages |

**왜 SvelteKit인가.** Astro + Svelte, Astro + React, Next.js와 비교했다.

- 랜딩 자유도의 상한은 넷이 같다. Three.js·셰이더·GSAP는 어디서나 똑같이 돈다.
- 차이는 세 군데서 난다. 페이지를 넘어 이어지는 연출(랜딩의 WebGL 장면이 하위 페이지 배경으로 이어짐), 과학·데이터 연출, 복잡한 제품형 3D 장면이다.
- betlab의 재료는 열·에너지·데이터라 앞의 둘이 중요하고, 둘 다 SvelteKit이 가장 쉽다. 제품형 3D 도우미는 React가 많지만 장면 하나는 Three.js 직접으로 충분하다.
- 같은 기능을 양쪽으로 구현한 PoC에서, 시나리오 그래프는 Svelte 36줄 대 React 55줄이었다. 받는 JS(gzip)는 2D 데모가 37.9 KB 대 133.5 KB, 3D 장면이 221.7 KB 대 307.3 KB였다(Three.js 약 187 KB는 양쪽 공통).
- 테크·연구 사이트 25곳을 조사하니 Next.js가 13곳이었다. 다만 그중 7곳이 Vercel에 올렸고 GitHub Pages에 올린 곳은 없었다. 움직임을 만드는 도구(GSAP 8곳, Three.js 7곳, Motion 9곳, Lenis 4곳)는 프레임워크와 무관했다.

### 메뉴

```
betlab   Research  Projects  Software  Publications  People  News  Blog      EN/KO  [Join]
         연구      프로젝트   소프트웨어  논문          구성원   소식  블로그
```

- **기본 언어는 영어**(`/`)이고 한국어는 `/ko` 아래에 둔다.
- **랜딩**: 첫 화면 연출 → 연구 주제 → 대표 프로젝트 → 최근 논문 → 소식 → 합류 안내.
- **연구**: 주제 4개(재생에너지 네트워크 설계·제어, 확률 예측·불확실성, 머신러닝 예측·제어, 엑서지). 주제마다 스크롤형 이야기 페이지.
- **프로젝트**: 연구 과제. 카드에서 상세 페이지로 이어지는 전환.
- **소프트웨어**: TMHP, DeepTimeSeries, enex-analysis-engine, reference-validator. 각 문서(`bet-lab.github.io/<repo>`)로 연결한다.
- **논문**: CV 실적 데이터에서 만들고 주제·연도·종류로 거른다.
- **구성원**: PI(CV 링크), 학생, 졸업생.
- **소식과 블로그는 따로 둔다.** 소식은 학회·수상·게재 소식, 블로그는 기술·연구 글이다.
- **합류하기** 버튼을 오른쪽 끝에 두고, 입학 희망자 FAQ로 보낸다.
- 별도 About 메뉴는 두지 않는다. 연구실 소개는 랜딩이, 연락처는 푸터가 맡는다.

## 남은 단계

### ④ 디자인 방향

분위기 4개를 모두 랜딩 첫 화면 시안으로 만들어 비교한다.

| 방향 | 참고 사이트 |
|---|---|
| 어두운 계측기·과학 | Alethia, Hume AI, Modal, Exante Labs |
| 시네마틱 산업 영상 | Anduril, Atlas Motion, Figure, T1 Energy |
| 밝은 편집·데이터 | Rerun, Etched, Palantir |
| 실사·자연 + WebGL 효과 | Until Labs, Enode, Cortical Labs |

방향마다 주가 되는 참고 사이트를 하나 정하고 두 가지를 합친다.

1. **Refero 스타일**(`refero_get_style`)에서 정적인 디자인 언어를 가져온다. 색의 역할, 서체와 크기 사다리, 배치 리듬, 컴포넌트 규칙, 해야 할 것과 하지 말 것이다.
2. **실제 사이트**를 열어 움직임을 관찰한다. 스크롤 연출, WebGL의 동작, 전환이다. Refero는 정지 화면과 설명만 주기 때문이다.

참고 사이트의 정체(로고·팔레트·서체·첫 화면 구도를 함께 쓰는 조합)는 복제하지 않는다. 장면은 betlab의 재료로 새로 짓는다. 열 흐름, 지중 열교환, 에너지 부하·예측 곡선, 실제 논문이 그 재료다.

### ⑤ 레이아웃

고른 방향으로 랜딩 전체와 하위 페이지(연구·논문·구성원 등)의 배치 시안을 만든다.

### 열린 문제

- 비공개인 CV 리포의 `works.toml`을 공개 사이트 빌드로 가져오는 방법
- 자체 도메인 이름
- 시네마틱 방향을 고를 경우 쓸 실험·현장 사진과 영상
- 출시 때 CV에 적힌 홈페이지 주소 갱신
