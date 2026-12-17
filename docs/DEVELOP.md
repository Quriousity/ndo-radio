# NDO Radio 개발 안내

## 실행

```sh
npm run link        # 전역(npm i -g) 패키지를 node_modules에 연결 (처음 한 번)
npm run dev         # 웹으로 보기 → http://localhost:1420
npm run tauri dev   # 데스크톱 앱으로 실행 (웹 서버를 따로 켜 두었다면 먼저 끄기)
npm run tauri build # 설치 파일 만들기 (맥 .dmg / 윈도우 -setup.exe)
```

배포: `src-tauri/tauri.conf.json`의 `version`을 올리고 같은 번호로 태그를 올리면, GitHub Actions(`.github/workflows/release.yml`)가 맥 · 윈도우 설치 파일을 만들어 Releases에 초안으로 올린다.

```sh
git tag v0.1.0 && git push origin v0.1.0
```

### 안드로이드 태블릿(.apk)

CI에서는 만들지 않고 맥에서 직접 빌드해 릴리즈 초안에 `NDO.Radio_<버전>_android.apk` 이름으로 올린다(안내문 표의 링크가 이 이름을 가리킴).

```sh
export JAVA_HOME=/opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home   # brew install openjdk@17
export ANDROID_HOME=/opt/homebrew/share/android-commandlinetools                    # brew install --cask android-commandlinetools
export NDK_HOME=$ANDROID_HOME/ndk/29.0.14206865
npx tauri android build --target aarch64 --target armv7 --apk
# → src-tauri/gen/android/app/build/outputs/apk/universal/release/app-universal-release.apk
```

- 서명 키: `~/.ndo-radio-signing/`(키 파일 + `keystore.properties`). `keystore.properties`를 `src-tauri/gen/android/`에 복사해 두면 release 빌드에 서명된다. 둘 다 깃에 올리지 않는다.
  **키를 잃어버리면 이미 설치한 태블릿에 업데이트를 덮어 설치할 수 없다**(지우고 새로 설치 → 예약이 지워짐). 따로 백업해 둘 것.
- 태블릿 화면: 가로 고정 · 화면 꺼짐 방지 · 상태 표시줄 숨김은 `src-tauri/gen/android/app/src/main/java/kr/ndo/radio/MainActivity.kt`와 매니페스트, 화면 맞춤 확대 · 축소는 `src/main.jsx`(viewport 폭)와 `base.css`의 `[data-tablet]`.
- 에뮬레이터로 볼 때는 메모리가 넉넉해야 한다(8GB 맥에서 빌드와 동시에 돌리면 '응답 없음'이 뜸). 디버그 빌드도 느리니 릴리즈 빌드로 확인.

다른 PC(예: 윈도우)에서 전역 설치 없이 쓰려면 `npm run link` 대신 `npm install`을 실행하면 된다.
데스크톱 앱 빌드에는 Rust가 필요하다(https://rustup.rs).

## 구조

| 위치 | 역할 |
|---|---|
| `src/core/channels.js` | 기본 채널 목록, 방송사 스트림 주소 받아오기, 사용자가 고친 목록 덧씌우기 |
| `src/core/player.js` | 재생(hls.js), 끊기면 주소를 새로 받아 자동 재연결 |
| `src/core/schedule.js` | 스케줄 · 예약 계산(요일, 겹침 검사, 켜진 스케줄) |
| `src/core/useRadio.js` | 재생·예약 상태, 5초마다 예약 확인 |
| `src/ui/planner/` | 예약표 서랍(채널 목록의 채널을 끌어 시간표에 놓기) |
| `src/ui/Radio.jsx` · `ChannelList.jsx` | 라디오 몸체(모든 테마 공통) · 오른쪽 채널 목록(주파수 순, 고치기) |
| `src/ui/parts/` | 노브·다이얼 같은 조작 부품 |
| `src/themes/` | 디자인(Classic · Japanese · Battle Field · Modern — 같은 라디오 몸체에 재질만 다름). 자세한 내용은 [DESIGN.md](DESIGN.md) |
| `src-tauri/` | 데스크톱 앱 설정 |

- 설정(테마 · 음량 · 목록 펼침)은 localStorage에 저장된다.
- 스케줄과 고친 채널 목록은 데스크톱 앱이면 앱 데이터 폴더의 `schedules.json` · `channels.json`(예: macOS `~/Library/Application Support/kr.ndo.radio/`), 브라우저면 localStorage에 같은 JSON으로 저장된다.
- MBC 주소 API와 KBS 월드라디오는 브라우저 직접 호출을 막아서, 웹에서는 개발 서버 프록시(`/proxy/mbc`, `/proxy/kbsworld`)를, 앱에서는 Tauri HTTP 플러그인을 쓴다.
- TBS FM·eFM과 부산영어방송은 영상 스트림이라 소리만 나와도 데이터는 영상만큼 쓴다. 부산MBC 주소는 날짜 코드가 들어가 매일 바뀐다(자동 계산).
- 예약은 앱(또는 웹 탭)이 열려 있어야 동작한다. 컴퓨터가 절전 상태면 깨우지 못한다.
