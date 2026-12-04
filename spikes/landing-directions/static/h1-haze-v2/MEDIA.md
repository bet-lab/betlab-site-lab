# H1 v2 `h1-haze-v2` 매체 기록

H1 v2는 H1의 매체를 **H1의 자리에서 그대로 읽는다**(페이지가 `/h1-haze-v2/`에 있으니 상대 경로 `../h1-haze/media/…`).
가로 판 넷(`s*-d.webp`)과 깊이 지도 여덟(`d*-d.webp`, `d*-m.webp`)이 그렇다 — 출처·허가·가공은 `static/h1-haze/MEDIA.md`에 있다.

새로 만든 것은 휴대폰 세로 판 넷뿐이고 `media/`(git 무시)에 있다. **새로 생성한 그림은 없다**(Magnific 호출 0회, 크레딧 0).
H1의 세로 판은 4k 원본(3840×1920)에서 자른 구간을 1170×1755로 줄여 실었는데, v2는 **같은 구간을 원본 해상도 그대로** 싣는다.
자르는 자리(`scenes.ts`의 `cut`: 시작 x · 폭 · 위에 덧댄 안개)가 H1과 같아서 H1의 세로 깊이 지도가 그대로 맞는다(시차가 어긋나지 않는다).

원본(3840×1920 PNG)은 `~/scratch/betlab-site-design-2026-12-04/h1-haze-work/orig/`(레포 밖, H1 작업 폴더), 자르는 스크립트와 중간 PNG는
`~/scratch/betlab-site-design-2026-12-04/v2/h1-haze-v2/work/`(`phone_plates.py`, `plates/`)에 있다.

**다른 체크아웃에서 띄울 때**: `media/`는 git에 없으므로 웹용 네 파일을 옮겨 놓아야 한다. 사본과 체크섬은
`~/scratch/betlab-site-design-2026-12-04/v2/h1-haze-v2/media/`(`SHA256SUMS`)에 있다 —
`mkdir -p static/h1-haze-v2/media && cp ~/scratch/betlab-site-design-2026-12-04/v2/h1-haze-v2/media/*.webp static/h1-haze-v2/media/`.
H1의 매체(`static/h1-haze/media/`)도 그 체크아웃에 있어야 한다(가로 판·깊이 지도를 그 자리에서 읽는다).

| 파일 | 종류 | 출처 | 저자 | 허가 | 가공 | 받은 날 |
| --- | --- | --- | --- | --- | --- | --- |
| `s1-roof-m.webp` | 생성 이미지(H1과 같은 그림) | H1의 `s1-roof` 4k 원본(GPT 2.6, seed 159603, https://www.magnific.com/app/creation/s7aWNfKl8e ) | — | 미확인(H1과 같음) | x 2074–3674px(1600×1920)을 자르고, 맨 위 300행을 뒤집어 480행으로 늘린 빈 안개를 위에 덧댐(H1과 같은 방법) → **1600×2400**, WebP q84(`cwebp -m 6 -sharp_yuv`), 216KB | 2026-12-04 |
| `s2-facade-m.webp` | 생성 이미지(H1과 같은 그림) | H1의 `s2-facade` 4k 원본(seed 722942, https://www.magnific.com/app/creation/N218cjq6D9 ) | — | 미확인(H1과 같음) | x 845–2125px 자름 → **1280×1920**, WebP q84, 73KB | 2026-12-04 |
| `s3-street-m.webp` | 생성 이미지(H1과 같은 그림) | H1의 `s3-street` 4k 원본(seed 709236, https://www.magnific.com/app/creation/79FD2KWJAL ) | — | 미확인(H1과 같음) | x 1920–3200px 자름 → **1280×1920**, WebP q84, 234KB | 2026-12-04 |
| `s4-pipes-m.webp` | 생성 이미지(H1과 같은 그림) | H1의 `s4-pipes` 4k 원본(seed 276990, https://www.magnific.com/app/creation/lJfc6Hfgv9 ) | — | 미확인(H1과 같음) | x 307–1587px 자름 → **1280×1920**, WebP q84, 309KB | 2026-12-04 |

무게: 새 세로 판 넷 합계 약 0.83MB(H1의 세로 판 넷은 0.62MB). 휴대폰 첫 화면에 필요한 것은 옥상 세로 판과 그 깊이 지도(216KB + 3KB).
페이지가 실제로 받는 매체 전체: 데스크톱은 H1과 같다(약 1.3MB), 휴대폰은 약 0.86MB.

화면의 임시 매체 표시(`Generated image`, 푸터의 한 줄)는 H1과 같이 둔다.
