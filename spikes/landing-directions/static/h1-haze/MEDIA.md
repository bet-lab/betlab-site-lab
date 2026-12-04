# H1 `h1-haze` 매체 기록

`media/` 폴더는 git에 올리지 않는다(`static/*/media/` 무시). 아래는 그 안의 파일이 어디서 왔는지다.
모두 Magnific(Premium 계정)의 생성물이고, 실제 건물·시설이 아니다. 화면에는 `Generated image` 표시를 단다.
허가: 응답에 허가 이름이 적혀 있지 않았다 — **미확인**(계정 플랜의 생성물 조건을 따름).

원본(3840×1920 PNG)과 가공 전 파일은 `~/scratch/betlab-site-design-2026-12-04/h1-haze-work/orig/`에 있다(레포 밖).

| 파일 | 종류 | 출처 | 저자 | 허가 | 가공 | 받은 날 |
| --- | --- | --- | --- | --- | --- | --- |
| `s1-roof-d.webp` · `s1-roof-m.webp` | 생성 이미지 | GPT 2.6(`mode: auto`), 4k 2:1, seed 159603. "안개 위로 솟은 사무동 옥상 모서리 — 냉각탑 둘, 단열 배관, 루버, 난간, 아래층 창의 호박빛. 왼쪽은 빈 안개와 먼 건물 둘." 기준 이미지(아래 후보 2)를 `references`로. https://www.magnific.com/app/creation/s7aWNfKl8e | — | 미확인 | `-d`: 3840×1920 WebP q84. `-m`: x 54.0~95.7% 구간(1600×1920)을 자르고, 글이 놓일 자리를 위해 맨 위 300행을 세로로 늘려 뒤집은 빈 안개 480행을 위에 덧댐 → 1170×1755 WebP q84 | 2026-12-04 |
| `s2-facade-d.webp` · `s2-facade-m.webp` | 생성 이미지 | GPT 2.6, 4k 2:1, seed 722942. "같은 안개, 비스듬히 본 유리 커튼월 입면 — 창의 3분의 1에 호박빛, 오른쪽으로 안개 속에 사라짐." 같은 기준을 `references`로. https://www.magnific.com/app/creation/N218cjq6D9 | — | 미확인 | `-d`: 3840×1920 WebP q84. `-m`: x 22.0~55.3% 구간(1280×1920), 1170×1755 | 2026-12-04 |
| `s3-street-d.webp` · `s3-street-m.webp` | 생성 이미지 | GPT 2.6, 4k 2:1, seed 709236. "같은 안개, 빈 거리 — 가까운 가로등과 겨울나무, 안개 속으로 줄지은 가로등, 젖은 노면, 전차선." 같은 기준을 `references`로. https://www.magnific.com/app/creation/79FD2KWJAL | — | 미확인 | `-d`: 3840×1920 WebP q84. `-m`: x 50.0~83.3% 구간(1280×1920), 1170×1755 | 2026-12-04 |
| `s4-pipes-d.webp` · `s4-pipes-m.webp` | 생성 이미지 | GPT 2.6, 4k 2:1, seed 276990. "같은 안개, 설비 데크의 단열 배관 셋과 주황 핸들 밸브 둘, 작은 등." 같은 기준을 `references`로. https://www.magnific.com/app/creation/lJfc6Hfgv9 | — | 미확인 | `-d`: 3840×1920 WebP q84. `-m`: x 8.0~41.3% 구간(1280×1920), 1170×1755 | 2026-12-04 |
| `d1-roof-d.webp` · `d1-roof-m.webp` | 깊이 지도 | Depth Anything 3(`images_depth_map`, maxSize 2048), `s1-roof` 원본에서. https://www.magnific.com/app/creation/ks82O2I16B | — | 미확인 | 반전(가까운 곳이 밝게), 1024×512(세로 판은 색 판과 같은 구간을 512×768으로), 팽창 3회 + 가우시안 흐림(σ 4, 세로 판 σ 3), WebP q90 | 2026-12-04 |
| `d2-facade-d.webp` · `d2-facade-m.webp` | 깊이 지도 | 같음, `s2-facade` 원본에서. https://www.magnific.com/app/creation/aFcJrOufSh | — | 미확인 | 같음 | 2026-12-04 |
| `d3-street-d.webp` · `d3-street-m.webp` | 깊이 지도 | 같음, `s3-street` 원본에서. https://www.magnific.com/app/creation/bxX3wRA5Y2 | — | 미확인 | 같음 | 2026-12-04 |
| `d4-pipes-d.webp` · `d4-pipes-m.webp` | 깊이 지도 | 같음, `s4-pipes` 원본에서. https://www.magnific.com/app/creation/CqTyj4qEEy | — | 미확인 | 같음 | 2026-12-04 |

쓰지 않은 것(계정 라이브러리에만 있음): 기준 장면 후보 3장(1k 2:1, GPT 2.6). 둘째 후보(seed 333069,
https://www.magnific.com/app/creation/rgtGyiXxtc )를 톤의 기준으로 삼아 위 네 장의 `references`에 넣었다. 나머지 둘은
https://www.magnific.com/app/creation/XmRju5wBfo , https://www.magnific.com/app/creation/JNHpAc5Oq4 .

안개 층·빛줄·빛점·글 뒤의 안개는 모두 코드로 그린다(WebGL 셰이더, Canvas 2D). 영상은 없다.

무게: 16개 파일 합계 약 1.9MB(가로 판 128~437KB, 세로 판 62~249KB, 깊이 지도 2~10KB). 첫 화면에 필요한 것은 옥상 판 한 장과 그 깊이 지도(가로 250KB, 세로 125KB).
