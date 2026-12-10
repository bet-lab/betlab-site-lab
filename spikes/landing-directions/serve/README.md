# 미리보기 운영

허브와 시안의 미리보기는 체크아웃(작업 폴더) 밖의 **미리보기 자리** 한 곳에서 돈다. 어느 체크아웃을 지우거나 다시 지어도 미리보기는 그대로다.
서버 코드의 자세한 동작(경로 검사, `--media`, 보드 상태)은 [../README.md](../README.md)의 「미리보기 서버」에 있다.

## 자리

미리보기 자리는 `SPIKE_PREVIEW`, 없으면 `~/Library/Application Support/betlab-site-preview/`다.

| 이름 | 무엇 |
|---|---|
| `build/` | 빌드의 페이지·스크립트·스타일·글꼴 등 사진·영상이 아닌 모든 파일 |
| `media/` | 모든 사진·영상(`.jpg` `.jpeg` `.png` `.webp` `.avif` `.mp4` `.webm`). 경로는 `static/` 아래와 같다(`sites/betlab/board/media/…`). 대부분 git 밖이라 **이 폴더가 그 매체의 하나뿐인 사본**이다 |
| `serve/` | 서버(`serve.mjs`, `board-api.mjs`). 원격 `main`의 것을 배포가 넣는다 |
| `deploys.jsonl` | 배포 기록. 한 줄이 한 배포다(맨 아래가 마지막) |
| `last-deploy.json` | 마지막 배포 기록을 읽기 좋게 둔 것 |

서버는 `serve/serve.mjs --root <자리>/build --media <자리>/media`로 돈다. 페이지는 `build/`에서, 사진·영상은 `media/`에서 찾는다.
보드 상태(`--state`)는 이 자리와 따로 `~/Library/Application Support/betlab-site/`에 있다. 배포는 상태를 건드리지 않는다.

이 자리를 쓰는 LaunchAgent는 둘이다. 같은 자리, 같은 상태를 서빙하므로 두 주소에서 같은 것이 보인다.

| 이름표 | 포트 |
|---|---|
| `org.betlab.site-spike` | 18380 |
| `org.dartwork.studio-spike` | 18396 |

## 배포

체크아웃에서 `spikes/landing-directions/`로 가서 다음을 실행한다.

```sh
node serve/deploy.mjs --dry-run   # 무엇이 바뀌는지만 본다(빌드는 한다)
node serve/deploy.mjs             # 빌드하고 미리보기 자리에 얹는다
node serve/deploy.mjs --log       # 최근 배포 다섯
```

배포는 다음 차례로 한다.

1. 원격 `main`을 받아 오고, HEAD가 그것을 포함하는지 본다. 포함하지 않으면 멈춘다. 옛 체크아웃이 새 페이지를 덮지 않게 하려는 것이다. 먼저 `main`을 합친다.
2. `pnpm install --frozen-lockfile` → `pnpm check` → `BUILD_WITHOUT_MEDIA=1 pnpm build`로 빌드한다. 매체는 미리보기 자리에 있으므로 이 체크아웃에 없어도 된다.
3. 빌드의 사진·영상 밖 파일을 `build/`에 얹는다. 없거나 다른 파일만 쓰고, 파일은 곁에 쓴 뒤 바꿔 끼운다. 그래서 열린 페이지가 반쯤 쓴 파일을 읽지 않는다.
4. 이 체크아웃의 `static/`에 있는 사진·영상을 `media/`에 얹는다. 같은 자리에 내용이 다른 파일이 있으면 더 새 파일을 남긴다.
5. 원격 `main`의 서버를 `serve/`에 넣는다. 그것이 바뀌었으면 이 자리를 쓰는 LaunchAgent를 다시 띄운다. 이때 2초쯤 502가 난다.
6. 기록을 남긴다(커밋, 시각, `main`에 없는 커밋, 커밋하지 않은 파일과 그것이 만드는 시안). 그 뒤 서버마다 `/healthz`와 보드가 200인지 본다.

배포는 **아무것도 지우지 않는다**. 다른 체크아웃이 얹은 시안이나 옛 빌드의 스크립트는 그대로 남는다.
다만 보드·비교처럼 시안 목록을 담은 페이지는 배포한 체크아웃의 것으로 바뀐다. 다른 세션이 커밋 전에 얹은 시안이 그 목록에 있었다면 목록에서 빠진다. 배포는 그런 시안을 기록에서 찾아 알린다.

### 커밋 전 시안만 얹기

```sh
node serve/deploy.mjs --only sites/betlab/<시안>
```

그 폴더(빌드 안의 경로)와 빌드의 해시 이름 스크립트(`_app/immutable`)만 얹는다. 매체도 `static/`의 같은 경로 아래 것만 얹는다. 보드 같은 다른 페이지는 바뀌지 않는다.
`--only`는 HEAD가 원격 `main`보다 뒤여도 된다. 기록에는 그 시안이 「main에 없는 페이지」로 남는다.

### 손으로 얹은 파일

미리보기 자리에 배포 없이 파일을 넣지 않는다. 넣었다면 다음 배포가 그 파일을 「마지막 배포 뒤에 손으로 얹은 것」으로 알아본다(파일의 변경 시각으로 가린다).
배포가 그런 파일을 바꾸게 되면 멈추고 목록을 낸다. 그 파일이 누구의 것인지 확인한 뒤 `--only`로 비켜 가거나 `--force`로 덮는다.

### 옵션

| 옵션 | 뜻 |
|---|---|
| `--dry-run` | 빌드까지만 하고 바뀔 것을 보인다. 아무것도 쓰거나 기록하지 않는다 |
| `--only <경로>` | 그 경로만 얹는다(여러 번 줄 수 있다) |
| `--no-check` | `pnpm check`를 건너뛴다 |
| `--no-build` | 이미 있는 `build/`를 얹는다 |
| `--force` | 손으로 얹은 파일도 바꾼다 |
| `--behind-ok` | HEAD가 원격 `main`보다 뒤여도 얹는다 |
| `--remote <이름>` | 원격 이름(기본은 `betlab-site-lab`을 가리키는 원격) |
| `--log [n]` | 최근 배포 n개를 보인다 |

## 설치·다시 설치

```sh
serve/install.sh install 18380                                       # org.betlab.site-spike
SPIKE_LABEL=org.dartwork.studio-spike serve/install.sh install 18396
serve/install.sh uninstall
```

- 설치는 미리보기 자리를 서빙한다. 자리에 서버와 빌드가 아직 없으면 멈춘다(배포를 먼저 한다).
- 다시 설치할 때 `SPIKE_TASTE`(스타일 캔버스 폴더)와 `SPIKE_MEDIA`(더 빌릴 매체 폴더)를 주지 않으면 지금 plist의 값을 그대로 쓴다. 바꾸려면 값을 준다(빈 값은 뺀다).
- 이름표 기본값은 `org.betlab.site-spike`다. 18396을 다시 설치할 때 `SPIKE_LABEL`을 빠뜨리면 18380을 덮는다.
- 머지 전의 서버나 페이지를 시험할 때는 다른 이름표·포트·상태 폴더로 이 체크아웃의 빌드를 띄운다. 예: `SPIKE_CHECKOUT=1 SPIKE_LABEL=org.betlab.site-spike-test SPIKE_STATE=<상태 사본> serve/install.sh install <포트>`. 운영 상태 폴더를 시험에 쓰지 않는다.
- 사설망 주소(Tailscale Serve)는 포트마다 따로 붙어 있다. 설치는 그 설정을 건드리지 않는다.

## 확인

```sh
curl -fsS http://127.0.0.1:18380/healthz
node serve/deploy.mjs --log
```

로그는 `~/Library/Logs/betlab-site/`에 있다(`<이름표>-access.log`, `<이름표>-server.log`).
