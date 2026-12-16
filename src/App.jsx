import { useCallback, useEffect, useRef, useState } from 'react';
import { load, save } from './core/storage.js';
import { useRadio } from './core/useRadio.js';
import { DEFAULT_THEME, SIDE_WIDTH, THEMES, themeById } from './themes/index.js';
import Planner from './ui/planner/Planner.jsx';
import Radio from './ui/Radio.jsx';

const IN_APP = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
const RADIO_W = 400; // 라디오 몸체 폭
const PLANNER_W = 600; // 데스크톱 앱에서 예약표를 열 때 늘어나는 폭

const DRAWER_MS = 300; // 예약표 서랍이 열리고 닫히는 시간(창 폭도 이만큼에 걸쳐 바뀐다)

// 데스크톱 앱: 예약표를 열고 닫을 때, 테마를 바꿀 때 창 폭을 맞춘다
// sideW: 라디오 옆 채널 목록 폭(접혀 있으면 0)
// 한 번에 바꾸지 않고 DRAWER_MS 동안 조금씩 늘이고 줄여서 서랍이 미끄러져 나오듯 보이게 한다
let resizeRun = 0;
async function fitWindow(plannerOpen, sideW, animate = true) {
  if (!IN_APP) return;
  try {
    const { getCurrentWindow, LogicalSize } = await import('@tauri-apps/api/window');
    const win = getCurrentWindow();
    const from = window.innerWidth;
    const to = sideW + RADIO_W + (plannerOpen ? PLANNER_W : 0);
    const run = ++resizeRun;
    if (!animate || from === to) return await win.setSize(new LogicalSize(to, window.innerHeight));
    const start = performance.now();
    const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
    for (;;) {
      if (run !== resizeRun) return; // 더 새로운 크기 변경이 시작됨
      const t = Math.min(1, (performance.now() - start) / DRAWER_MS);
      await win.setSize(new LogicalSize(Math.round(from + (to - from) * ease(t)), window.innerHeight));
      if (t === 1) return;
      await new Promise(requestAnimationFrame);
    }
  } catch (err) {
    console.warn('[radio] 창 크기 변경 실패:', err);
  }
}

function useNarrow() {
  const [narrow, setNarrow] = useState(() => window.innerWidth <= 440);
  useEffect(() => {
    const onResize = () => setNarrow(window.innerWidth <= 440);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return narrow;
}

export default function App() {
  const radio = useRadio(); // 테마를 바꾸거나 예약표를 열어도 재생 상태는 그대로 유지된다
  const [themeId, setThemeId] = useState(() => load('theme', DEFAULT_THEME));
  const [plannerOpen, setPlannerOpen] = useState(false);
  const [plannerClosing, setPlannerClosing] = useState(false);
  const theme = themeById(themeId);
  // 라디오 옆 채널 목록 펼침 여부. 껐다 켜도 그대로
  const [sideOpen, setSideOpen] = useState(() => load('side', true));
  useEffect(() => save('side', sideOpen), [sideOpen]);
  const side = { open: sideOpen, toggle: () => setSideOpen((v) => !v) };
  const narrow = useNarrow();
  const flush = IN_APP || narrow;

  useEffect(() => {
    document.documentElement.dataset.theme = theme.id;
    save('theme', theme.id);
  }, [theme.id]);

  useEffect(() => {
    const root = document.documentElement;
    if (flush) root.dataset.flush = '';
    else delete root.dataset.flush;
    if (IN_APP) root.dataset.app = '';
  }, [flush]);

  // 서랍을 닫기 시작하는 순간부터 창도 같이 줄어든다
  const sideW = sideOpen ? SIDE_WIDTH : 0;
  const drawerOpen = plannerOpen && !plannerClosing;
  useEffect(() => {
    fitWindow(drawerOpen, sideW);
  }, [drawerOpen, sideW]);

  // 닫을 때는 서랍이 들어가는 애니메이션을 보여 준 뒤 치운다
  const closePlanner = useCallback(() => {
    setPlannerClosing(true);
    setTimeout(() => {
      setPlannerOpen(false);
      setPlannerClosing(false);
    }, DRAWER_MS);
  }, []);
  const planner = { open: plannerOpen && !plannerClosing, toggle: () => (plannerOpen ? closePlanner() : setPlannerOpen(true)) };

  // 예약표가 열려 있으면 라디오의 채널 버튼을 끌어 시간표에 놓을 수 있다(누르기만 하면 평소처럼 채널 선택)
  const plannerApi = useRef(null);
  const channelDrag = (e, channel) => {
    if (planner.open) plannerApi.current?.beginNew(e, channel);
  };

  return (
    <div className={`stage ${plannerOpen ? 'has-planner' : ''}`}>
      <Radio theme={theme} radio={radio} planner={planner} side={side} channelDrag={channelDrag} settings={{ themes: THEMES, themeId: theme.id, onTheme: setThemeId }} />
      {plannerOpen && <Planner radio={radio} closing={plannerClosing} onClose={closePlanner} apiRef={plannerApi} />}
    </div>
  );
}
