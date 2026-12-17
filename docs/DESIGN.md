# NDO Radio 디자인 정리

모든 테마가 **같은 라디오 몸체**(`ui/Radio.jsx` + `themes/radio.css`)를 쓰고, **재질(색 · 질감 · 글꼴)만** 다르다.
구조와 동작은 클래식에서 다듬은 그대로다: 스피커 그릴과 로고 → 패널(표시등 · 주파수 표시창 · 큰 주파수 다이얼 · 양쪽 모서리 전원/음량 노브)
→ 건반 줄 SET · SCHEDULE · LIST → SET 판 서랍(아래로) · 채널 목록(오른쪽) · 예약표 서랍(오른쪽, 이름표 막대와 나사).
테마는 SET 판에서 고르고 `localStorage['ndo.theme']`에 저장된다. 기본값은 `classic`.

![클래식 + 예약표](screens/classic-planner.png)

## 테마

| id | 이름 | 재질 | 화면 |
|---|---|---|---|
| `classic` (기본) | Classic | 호두나무 상자, 금색 타공 그릴과 필기체 `NDO`, 헤어라인 금색 패널, 어두운 유리 표시창의 호박색 숫자, 금색 노브, 나무 건반, 마호가니 이름표 막대와 황동 나사, 호박색 불빛 | [classic.png](screens/classic.png) |
| `digital` | Japanese | 90년대 일본 미니 컴포넌트. 무광 검은 플라스틱, 검은 타공 그릴과 굵기 대비가 큰 은색 슬랩 세리프 `NDO`(직접 그림: 가는 세로획 · 굵은 사선과 둥근 옆면 · 브래킷 세리프), 헤어라인 은색 알루미늄 패널, 반사형 LCD(회녹색 바탕 · 검은 숫자), 은색 노브 · 검은 깔쭉이, 검은 고무 건반, 검은 알루미늄 막대와 은색 나사, 초록 LED | [digital.png](screens/digital.png) |
| `field` | Battle Field | 군용 야전 무전기. 국방색 철판(요철 질감), 검은 철 그릴과 모서리 깎은 굵은 카키 스텐실 `NDO YS-1`(직접 그림), 무광 건메탈 패널, 주황 백라이트 LCD(검은 숫자), 검은 깔쭉이 노브와 주황 표시선, 국방색 철판 막대와 쇠 나사, 목록의 지금 채널도 주황 LCD 판, 주황 불빛 | [field.png](screens/field.png) |
| `modern` | Modern | 밝은 크림색 플라스틱 탁상 라디오. 밝은 회색 그릴과 굵은 `NDO`(직접 그림: N의 왼쪽 기둥이 끊긴 검은 막대 + 아래 끝 주황 정삼각형 하나), 흰 패널, 검은 표시창(크림 숫자), 흰 노브와 주황 표시선, 흰 건반, 숯색 목록 · 이름표 막대, 주황 불빛 | [modern.png](screens/modern.png) |

실제 회사 이름·로고·모델명은 쓰지 않는다(`YS-1` 같은 이름은 지어낸 것).

## 폴더

```
src/
  core/            재생·예약 로직 (화면과 무관)
  ui/              화면
    Radio.jsx      라디오 몸체(모든 테마 공통)
    TuningDial.jsx 주파수 다이얼 · ChannelList.jsx 채널 목록 · ThemePicker.jsx(SET 판 2 × 2) · PlannerButton.jsx
    logos.jsx      그린 로고(일본산 · 야전 · 모던). 테마 등록부의 logo에 글자 대신 컴포넌트를 넣는다
    planner/       예약표 서랍 (시간표, 끌어 놓기 · 끌어 고치기)
    parts/         조작 부품의 뼈대: Knob(음량), StepKnob(다이얼), PowerKnob(전원), tick(효과음)
  themes/
    base.css       글꼴 선언, 공용 토큰 목록, 레이아웃 뼈대
    radio.css      라디오 몸체 CSS(배치 · 크기 · 움직임). 색 · 질감 · 글꼴은 전부 재질 변수로 받는다
    index.js       테마 등록부(id · 이름 · 로고 글자 · SET 판 미리보기 색)
    <테마>/        <테마>.css(재질 변수 값만), assets/(질감 SVG + README.md)
  assets/fonts/    나눔명조(클래식 한국어 이름 글꼴) · Pinyon Script(클래식 로고 대신 글꼴) + OFL 라이선스
```

## 테마를 만드는 규칙

1. 테마 CSS는 `[data-theme='<id>'] { … }` **한 덩어리의 변수 값만** 둔다. 배치나 동작을 테마마다 바꾸지 않는다 — 다른 테마로 바꿔도 같은 라디오를 다른 재료로 만든 것처럼 이어져 보여야 한다.
2. **재질 변수**(라디오 몸체용, `themes/radio.css`가 씀). 목록과 클래식 값은 `themes/classic/classic.css`가 기준이다.

   | 묶음 | 변수 |
   |---|---|
   | 기본 색 · 글꼴 | `--m-gold-hi/-gold/-gold-lo`(어두운 바탕 위 밝은 글씨 단계), `--m-ink`(패널 위 글씨), `--m-cream`(목록 글씨), `--m-ring`(다이얼 링), `--m-red`, `--m-font-serif/-engrave/-engrave-ko` |
   | 몸체 | `--body-bg(-side)`, `--body-radius`, `--body-hi(-flush)`, `--body-seam`, `--groove`(몸체에 파인 홈), `--drop(-deep)`, 밝은 몸체면 `--body-ink(-shadow)` · `--body-rule` |
   | 그릴 · 로고 | `--grille-plate/-hole/-rim/-light/-shade/-edge/-cone`, 글자 로고 `--logo-font/-size/-weight/-spacing/-ink/-shadow`, 그린 로고 `--logo-h/-ink/-accent/-filter` |
   | 패널 · 표시창 | `--plate-bg(-size)`, `--plate-edge`, `--plate-emboss`, `--lamp-off/-rim`, `--window-bg/-frame`, `--readout-font/-off/-on(-glow)/-live(-glow)` |
   | 불빛 | `--glow(-faint/-shadow)`(다이얼 이동 범위 · 음량 호), `--lit-text/-glow`(켜진 스케줄 이름), `--red-dim/-glow`(건반 불) |
   | 다이얼 · 노브 | `--ring-tick/-dead`, `--pin-edge`, `--dial-cap(-shadow)`, `--dial-mark(-hi)`, `--knob-ring(-edge)/-skirt/-cap/-sheen`, `--meter-track(-hi)` |
   | 건반 | `--key-bg`, `--key-edge(-low)`, `--key-rim`, `--key-base`, `--key-ink(-hi)`, `--key-ink-shadow` |
   | 홈(SET 판 · 목록) | `--well(-shadow)`, `--scroll-thumb`, `--rule(-strong)`, `--head-glow`, `--hover(-strong)`, `--list-freq`, `--sel-plate(-size)`/`--sel-ink(-soft)`(지금 채널 판), `--form-bg`, `--field-bg`, `--ok-bg/-ink`, `--warn-ink`, `--name-font` |
   | 이름표 막대 | `--plank-bg/-edge/-ink`, `--screw-head/-slot` |
3. **공용 토큰**(예약표 종이 · 블록 · 공용 부품용): `--page-bg`, `--font-ui`, `--ink`, `--surface(-ink/-muted/-line/-tex)`, `--selected-bg`, `--accent`, `--danger`, `--saturday`, `--radius-card/-control`, `--tt-bg/-line/-today/-now`, `--block-bg/-ink/-muted`, `--brand-*`. 뜻은 `themes/base.css` 맨 위.
4. 질감은 손으로 쓴 SVG를 `assets/`에 두고 `assets/README.md`에 무엇을 어디에 쓰는지 적는다. SVG 안에는 주석을 넣지 않는다(CSS 데이터 URI로 들어가면 한글 주석이 깨질 수 있음). 여러 색 위에 겹칠 질감은 바탕을 칠하지 않고 투명하게 만든다(야전 `grain.svg`).

### 새 테마 추가 순서
1. `src/themes/<id>/<id>.css`에 `classic.css`를 복사해 `[data-theme='<id>']`로 바꾸고 값만 고친다(필요하면 `assets/`).
2. `src/themes/index.js`에 CSS import와 `THEMES` 항목(id · 영어 이름 · 로고 글자 · 미리보기 색) 추가.
3. `npm run dev`로 확인 → SET 판, LIST 목록(고치기 모드 포함), 예약표 서랍(이름표 막대 · 켜진 스케줄 불빛)까지 본다.

## 조작 방식 (마우스로 돌리는 부품)

오디오 플러그인·웹 노브 관례를 참고해 정했다.

| 부품 | 쓰는 곳 | 조작 |
|---|---|---|
| `Knob` (연속 값) | 음량 노브 | **위아래로 끌기**(위 = 크게, 끝에서 끝까지 약 150px), Shift = 미세 조정, 휠 2씩, 방향키 5씩, 더블클릭 = 기본값(70). 10 단위마다 딸깍. 숫자 대신, 음량을 바꾸는 동안만 노브 둘레 홈에 불빛 호(`--glow`)가 음량만큼 찬다 |
| `StepKnob` (칸 나뉜 값) | 주파수 다이얼 | 큰 노브는 **잡고 원을 그리며 돌리기**(잡은 곳 기준 상대 회전이라 튀지 않음), 단 가운데 근처(반지름 32% 안)를 잡으면 위아래 끌기. 작은 노브는 위아래 끌기. 칸마다 딸깍, 손을 떼면 그 채널로. 휠·방향키는 한 칸씩(0.4초 멈추면 확정). `wheel={false}`면 휠로는 안 돌고 잡아야만 돈다(주파수 다이얼: 잡은 동안 눌려 들어감). 끝 칸을 넘겨 돌리면 최대 8° 더 밀렸다 튕겨 돌아오고 `onLimit('lo' | 'hi')`, 잡고 놓을 때 `onHold(bool)`. |
| 주파수 표시창 | 패널 윗줄 가운데 | 지금 주파수(소수점까지 + MHz)를 호박색 숫자로. 다이얼을 돌리는 동안엔 고르는 중인 방송국을 더 밝게 보여 준다. 다이얼 밖 채널이면 AM 972 · WEB · 지역 이름 |
| `PowerKnob` | ON/OFF | 누르면 켜짐/꺼짐(두 칸 스위치는 돌리는 것보다 누르는 쪽이 덜 어색함) |

## 채널과 묶음

채널은 41개이고 `src/core/channels.js`에서 6개 묶음으로 나뉜다: 지상파 · 방송사 · 종교·음악 · 수도권 · 부산 · 대구.
화면에서는 묶음 대신 오른쪽 목록에 FM(주파수 낮은 순) · AM · 인터넷 · 지역으로 나눠 늘어놓는다(`sortByFreq`, `ChannelList`). 직접 추가한 채널은 '내 채널' 묶음.
주파수 다이얼은 서울 FM 주파수 채널만 칸으로 걸린다(`onFmDial`). 앱을 열면 주파수가 가장 낮은 채널에 맞춰진다(켜진 스케줄에 지금 시각 예약이 있으면 그 채널).

## 예약표 서랍

- 라디오 몸체 **뒤에서 오른쪽으로 미끄러져 나오는** 서랍. 데스크톱 앱에서는 창 너비가 600만큼 늘어난다(오른쪽 목록이 펼쳐져 있으면 656 → 1256).
- 데스크톱 앱 창은 사용자가 크기를 바꾸지 못하고 앱이 맞춘다(`core/appWindow.js`): 높이는 라디오 몸체 내용 높이(약 500, SET 판을 펼치면 약 630), 예약표가 열려 있으면 최소 640. 가장 큰 상태도 13인치(1440 × 900)에 들어간다.
- 제목줄: 맥은 투명하게 겹쳐 신호등 단추가 테마 몸체 위에 놓이고(윗여백 34px, 맨 위 28px를 잡고 끌어 창 이동), 윈도우는 제목줄 밝기를 테마의 `tone`(dark | light)에 맞춘다.
- 여닫기는 Schedule 버튼 하나로 한다(열려 있는 동안 버튼이 눌린 채로 걸려 있음). 예약표 안의 `닫기`는 브라우저 폭 980px 이하에서 화면을 덮어 띄울 때만 보인다.
- 열고 닫을 때 서랍 폭이 0 ↔ 끝까지 부드럽게 늘고 줄어 라디오가 미끄러지듯 옆으로 비킨다(안쪽 내용은 폭 고정 · 오른쪽 끝에 붙어 있어 라디오 뒤에서 밀려 나오는 것처럼 보임). 데스크톱 앱은 창 폭을 0.3초에 걸쳐 조금씩 바꾼다.
- 서랍을 열면 먼저 **스케줄 목록**(이름표만 줄지어 있음)과 맨 아래 `+`. 스케줄 하나가 일주일치 시간표 한 벌이다.
  - 이름표를 누르면 그 아래로 **접힌 종이 시간표가 펼쳐진다**(`PaperFold`: 띠 4장이 지그재그로 접혀 있다가 위에서부터 펴지고, 꺾인 각도만큼 음영 · 다 펴지면 진짜 시간표가 나타남, 바스락 소리). 한 번에 하나만 펼치고, 다시 누르면 접힌다.
  - 예약은 채널 목록의 채널을 펼친 시간표에 끌어다 놓아 만든다(놓을 때 종이에 펜으로 끄적이는 소리). 종이나 블록을 누르기만 하면 아무 일도 없다(편집 카드 없음).
  - 놓인 예약을 시간표 밖으로 끌어내면 붉게 기운 칩("놓으면 삭제")이 따라오고, 놓으면 종이 구기는 소리와 함께 그 예약(여러 요일이면 전부)이 지워진다.
  - **켜진 스케줄**(마지막으로 펼친 것, 접어도 켜진 채)은 이름표 글씨에 불이 들어오고(클래식 호박색 · 일본산 초록 · 야전/모던 주황, 예약이 비어 있어도 흐리지 않음), 서랍 제목 옆(SCHEDULE │ 이름)에도 이름이 한 번 더 나온다. 자동 재생은 켜진 스케줄 하나만 따른다.
  - 연필(펼친 이름표는 늘 보이고, 나머지는 올리면 보임): 누르면 이름 입력칸과 휴지통(누르면 바로 삭제). `+`는 새 스케줄(기본 이름 Schedule N)을 만들어 바로 펼치고 이름 입력. 이름 · 서랍 제목은 라디오와 같은 새김 대문자. 이름표는 서랍 바닥보다 짙은 막대(테마 재질)에 접시머리 일자 나사 두 개(홈 방향이 서로 다름).
  - 아이콘은 Lucide 세트(`lucide-react`, 선 굵기 2.25)를 쓴다.
  - 늘리고 줄일 때(위 · 아래 · 양옆) 같은 스케줄의 다른 예약에 닿으면 더 넘어가지 못하고 그 자리에서 멈춘다(닿는 순간 둔탁한 소리). 겹침은 펼친 스케줄 안에서만 본다.
- 채널 목록 고치기: 목록 아래 도구줄의 연필 → 고치기 모드. 줄을 누르면 그 자리에 고치기 칸(주파수 — 비우면 인터넷, `AM 972`처럼 쓰면 AM · 방송사 · 이름 · 스트림 주소, 휴지통). `+`로 새 채널(주소 필수, `.m3u8`이 아니면 바로 재생). 되돌리기 아이콘은 두 번 눌러 기본 목록으로 초기화.
  - 저장: `channels.json`에 기본 목록과 달라진 것만({ edits, removed, added }) 둔다(앱이 갱신돼 기본 목록이 바뀌어도 따라가게). 방송사 서버에서 주소를 받아오는 기본 채널은 주소 칸이 없다.
  - 새 이름표는 위에서 '툭' 내려앉는다. 예약이 없는 스케줄은 글씨 · 나사가 흐리다.
- 24시간 × 7일 시간표. 예약을 만드는 방법은 **채널 목록의 채널을 끌어 시간표에 놓기** 하나뿐이다.
  - 처음 놓을 때: 그 시간의 **정각**에 1시간짜리로 생긴다.
  - 블록 옮기기: **요일 단위 · 정각 단위**로 딱딱 걸린다.
  - 블록 위·아래 가장자리 끌기: **10분 단위**로 길이 조절.
  - 칸이 바뀔 때마다 딸깍 소리(`ui/parts/tick.js`, Web Audio — 소리 파일 없음).
  - 블록 고치기는 끌기만으로: 몸통을 끌면 옮기기(정각 단위), 위 · 아래 끝은 시각(10분 단위), 양옆 끝은 요일(이어진 요일 묶음의 양 끝 블록에만, 하루 넘을 때마다 딸깍).
- 저장: 스케줄은 `schedules.json` 하나(`{ version, active, schedules: [{ id, name, entries }] }`). 데스크톱 앱은 앱 데이터 폴더(macOS `~/Library/Application Support/kr.ndo.radio/`, Windows `%APPDATA%\kr.ndo.radio\`)에 Rust 명령(`read_data` · `write_data`)으로 읽고 쓴다 — 임시 파일에 쓴 뒤 바꿔 넣고, 직전 파일은 `.bak`으로 남긴다. 브라우저는 `localStorage['ndo.file.schedules']`. 예전 `ndo.schedule`이 있으면 처음 한 번 '스케줄 1'로 옮겨 온다.
- 끌어서 시간표 위·아래 가장자리에 머물면 자동 스크롤. 라디오에서 끌고 들어오는 길에 가장자리를 스치는 것으로는 스크롤되지 않는다.

## 글꼴

| 용도 | 글꼴 | 출처 |
|---|---|---|
| 한국어 채널 이름(클래식) | 나눔명조 | `src/assets/fonts`, 구글 폰트 저장소에서 받음. SIL OFL 1.1 (`OFL.txt`) |
| 클래식 로고 필기체(맥 Snell Roundhand · 윈도우 Segoe Script가 없을 때, 예: 안드로이드) | Pinyon Script | `src/assets/fonts`, 구글 폰트 저장소에서 받아 영문 · 숫자만 남김. SIL OFL 1.1 (`OFL-PinyonScript.txt`) |
| 영문 새김 글씨 | Copperplate → Optima/Georgia | 맥 기본 / 윈도우 대체 |
| 필기체 로고 | Snell Roundhand → Segoe Script | 맥 기본 / 윈도우 대체 |
| 일본산 · 야전 새김 글씨 | DIN Alternate · DIN Condensed → Bahnschrift | 맥 기본 / 윈도우 기본 |
| 그 밖의 한국어 | Apple SD Gothic Neo → 맑은 고딕 | 시스템 |
