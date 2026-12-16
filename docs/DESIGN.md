# NDO Radio 디자인 정리

화면은 **라디오 몸체(테마마다 다름)** + **공용 부품(예약표 서랍, 설정 시트, 노브 같은 조작 부품)** 으로 나뉜다.
테마는 설정 → 디자인에서 고르고(클래식은 조작부의 SET 버튼, 나머지는 아래 "설정" → 시트), 고른 값은 `localStorage['ndo.theme']`에 저장된다. 기본값은 `classic`.

![클래식 + 예약표](screens/classic-planner.png)

## 테마

| id | 이름 | 느낌 | 화면 |
|---|---|---|---|
| `classic` (기본) | 클래식 | 호두나무 상자 탁상 라디오. 금색 타공 그릴(가운데 굵은 필기체 NDO Radio), 나무 홈에 박힌 헤어라인 금색 패널, 큰 주파수 다이얼(88–108) + 오른쪽 튜닝 표시 막대, 황동 받침 링의 VOL · ON/OFF 노브와 SET 누름 버튼, 받침 홈 안의 베이클라이트 프리셋 키, 서랍 앞판 모양 Schedule 버튼(종이 이름표 + 반달 손잡이) | [classic.png](screens/classic.png) |
| `amp` | 빈티지 | 빈티지 기타 앰프. 토렉스, 황동 패널, 바늘 다이얼, 상아색 건반 | [amp.png](screens/amp.png) |
| `digital` | 일본산 | 검은 소형 휴대용 디지털 라디오. 천 스피커, 윗면 숫자 프리셋 · 음량 휠, 흰 백라이트 LCD(큰 시계), 은색 테두리 조그 다이얼 | [digital.png](screens/digital.png) |
| `field` | 야전 | 차량용 무전기(CB). 호박색 LCD + 7세그먼트, S미터, 깔쭉이 노브(VOL · CH), 주황 PWR, 회색 고무 키 | [field.png](screens/field.png) |
| `modern` | 모던 | 밝고 단순한 기본 화면 | [modern.png](screens/modern.png) |

실제 회사 이름·로고·모델명은 쓰지 않는다(화면의 `CB-9` 같은 이름은 지어낸 것).

## 폴더

```
src/
  core/            재생·예약 로직 (화면과 무관)
  ui/              공용 화면 부품
    planner/       예약표 서랍 (시간표, 끌어 놓기, 블록 편집 카드)
    parts/         조작 부품의 뼈대: Knob, StepKnob, PowerKnob, ThumbWheel, ToggleSwitch, SegmentDisplay, tick(딸깍 소리)
  themes/
    base.css       글꼴 선언, 공용 토큰 목록(아래 표), 레이아웃 뼈대
    index.js       테마 등록부
    <테마>/        <테마>Radio.jsx, <테마>.css, assets/(질감 SVG + README.md)
  assets/fonts/    나눔명조(한국어 제목 글꼴) + OFL 라이선스
```

## 테마를 만드는 규칙

1. **모든 CSS는 `[data-theme='<id>']` 아래에만** 쓴다. 다른 테마에 새지 않는다.
2. 테마 CSS 맨 위에서 **공용 토큰**을 채운다. 예약표·설정 시트·편집 카드는 이 토큰만 보고 색을 정한다.

   | 토큰 | 뜻 |
   |---|---|
   | `--page-bg` | 창 바탕 |
   | `--font-ui`, `--font-display` | 기본 글꼴, 큰 글씨 글꼴 |
   | `--ink`, `--ink-muted`, `--line` | 몸체 위 글자·흐린 글자·구분선 |
   | `--surface`, `--surface-ink`, `--surface-muted`, `--surface-line`, `--surface-tex` | 카드(편집 카드 등) 바탕·글자·테두리·질감 |
   | `--control-bg`, `--input-bg`, `--selected-bg`, `--selected-ink`, `--switch-off` | 칩·입력칸·선택 상태 |
   | `--accent`, `--danger` | 강조색, 경고색 |
   | `--radius-card`, `--radius-control` | 모서리 |
   | `--overlay`, `--sheet-bg`, `--sheet-ink` | 설정 시트 |
   | `--tt-bg`, `--tt-line`, `--tt-today`, `--tt-now` | 시간표 바탕·줄·오늘 열·지금 선 |
   | `--block-bg`, `--block-ink`, `--block-muted` | 예약 블록 |
   | `--brand-kbs`, `--brand-mbc`, `--brand-sbs`, `--brand-ebs` | 방송사 색 띠 |

   테마 고유 색은 `--w-*`(classic), `--a-*`(amp), `--d-*`(digital), `--f-*`(field)처럼 접두어를 붙여 맨 위 "원색 팔레트"에 모은다.
3. **부품은 뼈대와 재질을 나눈다.** `ui/parts/parts.css`가 크기·배치·동작(회전 등)을 정하고, 테마 CSS는 색·질감·그림자만 입힌다.
   예: `.knob`의 지름은 `--knob-size`, 눈금 숫자 반지름은 `--knob-r`.
4. 테마 컴포넌트는 `({ radio, planner, channelDrag, onOpenSettings })`를 받는다.
   - `radio`: `core/useRadio.js`가 주는 상태와 동작(`channel`, `status`, `on`, `volume`, `toggle`, `pick`, `select`, `now`, `schedule`, `autoSlot` …)
   - 채널 버튼(프리셋)은 `bankSlots(bank)`로 지금 묶음의 9칸을 그리고(빈칸은 `null` → `is-empty`), 위에 `<BankTabs>`를 둔다.
     묶음 상태는 `useBank(channel)` — 다이얼이나 예약으로 채널이 바뀌면 그 채널의 묶음으로 따라간다.
   - 주파수 글자는 `freqLabel(c)`('93.1 MHz' · 'AM 972 kHz' · '부산' · '인터넷'), FM 다이얼에는 `onFmDial(c)`인 채널만 올린다.
   - 채널 버튼에 `onPointerDown={(e) => channelDrag(e, c)}`를 달면 예약표가 열려 있을 때 그 버튼을 끌어 시간표에 놓을 수 있다(그냥 누르면 평소처럼 채널 선택).
   - 몸체 아래에 `<PlannerButton>`과 `<SettingsButton>`을 둔다.
5. 질감은 손으로 쓴 SVG를 `assets/`에 두고 `assets/README.md`에 무엇을 어디에 쓰는지 적는다. SVG 안에는 주석을 넣지 않는다(CSS 데이터 URI로 들어가면 한글 주석이 깨질 수 있음).

### 새 테마 추가 순서
1. `src/themes/<id>/` 폴더에 `<Id>Radio.jsx`, `<id>.css`, `assets/` 만들기 (기존 테마 하나를 복사해서 시작하면 편하다)
2. `src/themes/index.js`에 CSS import, 컴포넌트 import, `THEMES` 항목(이름·설정 화면 미리보기 색) 추가
3. `npm run dev`로 확인 → 예약표를 열어 서랍 모양, 채널 버튼 끌어 놓기까지 확인

## 조작 방식 (마우스로 돌리는 부품)

오디오 플러그인·웹 노브 관례를 참고해 정했다.

| 부품 | 쓰는 곳 | 조작 |
|---|---|---|
| `Knob` (연속 값) | 음량 노브 | **위아래로 끌기**(위 = 크게, 끝에서 끝까지 약 150px), Shift = 미세 조정, 휠 2씩, 방향키 5씩, 더블클릭 = 기본값(70). 조작 중에 값 말풍선, 10 단위마다 딸깍. 클래식은 양옆 − / + 로 10씩 |
| `StepKnob` (칸 나뉜 값) | 주파수 다이얼(클래식), 조그 다이얼(일본산), CH 노브(야전) | 큰 노브는 **잡고 원을 그리며 돌리기**(잡은 곳 기준 상대 회전이라 튀지 않음), 단 가운데 근처(반지름 32% 안)를 잡으면 위아래 끌기. 작은 노브는 위아래 끌기. 칸마다 딸깍, 손을 떼면 그 채널로. 휠·방향키는 한 칸씩(0.4초 멈추면 확정). 일본산 조그는 가운데 누르기 = 재생/정지 |
| 튜닝 표시 막대 | 클래식 다이얼 오른쪽 | 88(아래)–108(위) 중 지금 위치만큼 호박색 빛이 찬다. 다이얼을 돌리는 동안은 칸에 붙기 전 연속 위치를 따라가고(`StepKnob`의 `onAngle`), 막대를 직접 위아래로 끌어도 고를 수 있다. 다이얼 밖 채널(AM·인터넷·지역)이면 비어 있다 |
| `PowerKnob` | 클래식 ON/OFF | 누르면 켜짐/꺼짐(두 칸 스위치는 돌리는 것보다 누르는 쪽이 덜 어색함) |
| `ThumbWheel` | 일본산 음량 휠 | 좌우(또는 위아래)로 끌기, 휠, 방향키, 더블클릭 = 기본값. 골 무늬가 실제로 굴러감 |

## 채널과 묶음

채널은 41개이고 `src/core/channels.js`에서 6개 묶음으로 나뉜다: 지상파 · 방송사 · 종교·음악 · 수도권 · 부산 · 대구.
라디오의 프리셋 버튼 9개는 고른 묶음의 채널을 보여 준다(실제 라디오의 FM1·FM2 프리셋 묶음처럼).
다이얼·조그·CH 노브는 묶음과 상관없이 넘어간다: 클래식·빈티지 다이얼은 서울 FM 주파수 채널만, 일본산 조그와 야전 CH 노브는 41개 전부.

## 예약표 서랍

- 라디오 몸체 **뒤에서 오른쪽으로 미끄러져 나오는** 서랍. 데스크톱 앱에서는 창 너비가 400 → 1000으로 늘어난다.
- 24시간 × 7일 시간표. 예약을 만드는 방법은 **라디오의 채널 버튼을 끌어 시간표에 놓기** 하나뿐이다.
  - 처음 놓을 때: 그 시간의 **정각**에 1시간짜리로 생긴다.
  - 블록 옮기기: **요일 단위 · 정각 단위**로 딱딱 걸린다.
  - 블록 위·아래 가장자리 끌기: **10분 단위**로 길이 조절.
  - 칸이 바뀔 때마다 딸깍 소리(`ui/parts/tick.js`, Web Audio — 소리 파일 없음).
  - 블록을 누르면 편집 카드(채널, 시작·끝 10분 단위, 요일, 켜기/끄기, 삭제).
- 끌어서 시간표 위·아래 가장자리에 머물면 자동 스크롤. 라디오에서 끌고 들어오는 길에 가장자리를 스치는 것으로는 스크롤되지 않는다.

## 글꼴

| 용도 | 글꼴 | 출처 |
|---|---|---|
| 한국어 제목(클래식·빈티지) | 나눔명조 | `src/assets/fonts`, 구글 폰트 저장소에서 받음. SIL OFL 1.1 (`OFL.txt`) |
| 영문 새김 글씨 | Copperplate → Optima/Georgia | 맥 기본 / 윈도우 대체 |
| 필기체 로고 | Snell Roundhand → Segoe Script | 맥 기본 / 윈도우 대체 |
| 야전 표시 글씨 | DIN Condensed → Bahnschrift | 맥 기본 / 윈도우 기본 |
| 그 밖의 한국어 | Apple SD Gothic Neo → 맑은 고딕 | 시스템 |
