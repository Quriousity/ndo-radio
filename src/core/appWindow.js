// 데스크톱 앱 창(Tauri) 다루기. 브라우저 · 태블릿 앱에서는 아무것도 하지 않는다.
// - 창 크기는 사용자가 바꾸지 못하고(tauri.conf.json resizable: false), 앱이 내용에 맞춘다.
//   높이 = 라디오 몸체의 내용 높이(SET 판을 펼치면 그만큼 늘어남, 약 500 → 630), 예약표를 열면 최소 640.
//   폭 = 라디오 400 + 채널 목록 256 + 예약표 600. 가장 큰 상태(1256 × 약 650)도 13인치 노트북(1440 × 900)에 들어간다.
// - 서랍(SET 판 · 채널 목록 · 예약표)을 여닫는 방식은 하나로 통일:
//   웹은 CSS 애니메이션으로 서랍 크기가 바뀌고, 앱은 내용은 그 자리에 두고 창 가장자리가 서랍처럼 움직인다.
//   화면(JS)은 목표 크기만 한 번 보내고, 중간 단계는 Rust(resize_window)가 일정한 간격으로 채운다
//   (매 프레임 JS → Rust를 오가며 바꾸면 박자가 들쭉날쭉해 창이 떨렸다).
// - 제목줄: 맥은 투명하게 겹쳐(titleBarStyle: Overlay) 테마 몸체가 맨 위까지 이어지고,
//   윈도우는 제목줄을 테마의 밝기(dark | light)에 맞춘다.
// - 안드로이드 태블릿 앱은 창이 곧 화면이라 크기를 다루지 않는다. 웹과 같은 배치를 화면에 맞춰 키우고 줄인다
//   (IS_TABLET, main.jsx의 viewport · App.jsx의 data-tablet).
const IN_TAURI = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
const IS_ANDROID = typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent);
export const IN_APP = IN_TAURI && !IS_ANDROID; // 데스크톱 앱 창(맥 · 윈도우)
export const IS_TABLET = IN_TAURI && IS_ANDROID; // 안드로이드 태블릿 앱
export const IS_MAC = typeof navigator !== 'undefined' && /Mac/.test(navigator.userAgent);

let api;
const getWin = async () => {
  api ??= await import('@tauri-apps/api/window');
  return api;
};

// 창이 늘고 줄 때의 박자. 웹에서 서랍이 열리고 닫히는 CSS 곡선과 같은 값
// (닫힘은 내용을 치우기 전에 끝나야 하므로 Radio.jsx SETUP_MS · LIST_MS, App.jsx DRAWER_MS보다 짧게)
const GROW = { ms: 420, curve: [0.22, 1, 0.36, 1] };
const SHRINK = { ms: 260, curve: [0.55, 0, 0.75, 0.25] };

// 바라는 창 안쪽 크기(논리 px). 높이 = max(라디오 몸체의 내용 높이, 최소 높이)
// 최소 높이는 예약표가 열려 있을 때만 생긴다(시간표가 너무 납작해지지 않게)
const want = { w: 0, content: 0, floor: 0 };
const sent = { w: 0, h: 0 };
let queued = false;
async function apply() {
  if (!IN_APP || queued) return;
  queued = true;
  await Promise.resolve(); // 같은 순간에 들어온 변경(폭 · 높이)을 한 번에 보낸다
  queued = false;
  const w = want.w;
  const h = Math.ceil(Math.max(want.content, want.floor));
  if (!w || !h || (w === sent.w && h === sent.h)) return;
  const first = !sent.w;
  const { ms, curve } = w > sent.w || h > sent.h ? GROW : SHRINK;
  Object.assign(sent, { w, h });
  try {
    const { invoke } = await import('@tauri-apps/api/core');
    await invoke('resize_window', { width: w, height: h, ms: first ? 0 : ms, curve });
  } catch (err) {
    console.warn('[radio] 창 크기 변경 실패:', err);
  }
}

// 라디오 몸체의 내용 높이(SET 판을 펴면 늘고, 접기 시작하면 바로 줄어든 값)
export function setContentHeight(h) {
  want.content = h;
  apply();
}

// 창 폭과 최소 높이(채널 목록 · 예약표를 열고 닫을 때)
export function setWindowFrame(w, floor) {
  want.w = w;
  want.floor = floor;
  apply();
}

// 제목줄 · 창 테두리 밝기를 테마에 맞춘다(윈도우 제목줄, 맥 창 그림자 · 신호등 단추 주변)
export async function setWindowTheme(tone) {
  if (!IN_APP) return;
  try {
    const { getCurrentWindow } = await getWin();
    await getCurrentWindow().setTheme(tone);
  } catch (err) {
    console.warn('[radio] 창 테마 변경 실패:', err);
  }
}
