# betlab 홈페이지

전남대학교 건축학부 Building Energy Technology lab(betlab)의 홈페이지 소스를 담는다.
GitHub Pages로 `https://bet-lab.github.io/` 에 게시한다.

## 현재 상태

- 사이트 구성, 디자인, 쓸 도구를 정하는 단계다. 아직 사이트 코드는 없다.
- 아직 아무것도 게시하지 않는다. `<org>.github.io` 이름의 리포는 Pages를 끌 수 없어서,
  게시 방식을 GitHub Actions 배포로 두고 배포 워크플로를 넣지 않았다. 첫 화면이 준비되면
  배포 워크플로를 더한다.
- 지금 운영 중인 홈페이지는 Notion을 Oopy로 게시한 `https://betlab.oopy.io` 다.
  새 사이트를 공개하면 이 주소를 대신한다.

## 정한 것

- 호스팅은 bet-lab org의 GitHub Pages다. 공개 리포이므로 빌드는 GitHub 호스트 러너에서 돌린다.
- 주소는 우선 `bet-lab.github.io` 를 쓰고, 자체 도메인은 나중에 사서 연결한다.
- 이 리포는 org 대표 사이트다. 여기에 자체 도메인을 걸면 같은 org의 프로젝트 문서
  (`bet-lab.github.io/TMHP` 등)도 기본으로 그 도메인 아래 경로에서 서비스된다.
  문서 리포에 따로 도메인을 걸면 그 리포만 이 동작에서 빠진다.
