# NDO Radio

정해진 시간에 정해진 라디오 채널을 틀어 주는 앱. React + Tauri 2, 맥·윈도우 공용.

## 실행

```sh
npm run link        # 전역(npm i -g) 패키지를 node_modules에 연결 (처음 한 번)
npm run dev         # 웹으로 보기 → http://localhost:1420
npm run tauri dev   # 데스크톱 앱으로 실행 (웹 서버를 따로 켜 두었다면 먼저 끄기)
npm run tauri build # 설치 파일 만들기 (맥 .dmg / 윈도우 .msi)
```

다른 PC(예: 윈도우)에서 전역 설치 없이 쓰려면 `npm run link` 대신 `npm install`을 실행하면 된다.
데스크톱 앱 빌드에는 Rust가 필요하다(https://rustup.rs).

## 구조

| 위치 | 역할 |
|---|---|
| `src/core/channels.js` | 채널 41개(6개 묶음), 방송사 스트림 주소 받아오기 |
| `src/core/player.js` | 재생(hls.js), 끊기면 주소를 새로 받아 자동 재연결 |
| `src/core/schedule.js` | 예약 계산(요일, 겹침 검사) |
| `src/core/useRadio.js` | 재생·예약 상태, 5초마다 예약 확인 |
| `src/ui/planner/` | 예약표 서랍(채널 버튼을 끌어 시간표에 놓기) |
| `src/ui/parts/` | 노브·다이얼 같은 조작 부품 |
| `src/themes/` | 디자인(클래식 · 빈티지 · 일본산 · 야전 · 모던). 자세한 내용은 [docs/DESIGN.md](docs/DESIGN.md) |
| `src-tauri/` | 데스크톱 앱 설정 |

- 설정과 예약은 브라우저 저장소(localStorage)에 저장된다. 웹 주소와 데스크톱 앱은 저장소가 서로 다르다.
- MBC 주소 API와 KBS 월드라디오는 브라우저 직접 호출을 막아서, 웹에서는 개발 서버 프록시(`/proxy/mbc`, `/proxy/kbsworld`)를, 앱에서는 Tauri HTTP 플러그인을 쓴다.
- TBS FM·eFM과 부산영어방송은 영상 스트림이라 소리만 나와도 데이터는 영상만큼 쓴다. 부산MBC 주소는 날짜 코드가 들어가 매일 바뀐다(자동 계산).
- 예약은 앱(또는 웹 탭)이 열려 있어야 동작한다. 컴퓨터가 절전 상태면 깨우지 못한다.
