import { useCallback, useEffect, useRef, useState } from 'react';
import { load, save } from './core/storage.js';
import { useRadio } from './core/useRadio.js';
import { DEFAULT_THEME, THEMES, themeById } from './themes/index.js';
import Planner from './ui/planner/Planner.jsx';
import SettingsSheet from './ui/SettingsSheet.jsx';

const IN_APP = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
const RADIO_W = 400; // 라디오 몸체 폭
const PLANNER_W = 600; // 데스크톱 앱에서 예약표를 열 때 늘어나는 폭

// 데스크톱 앱: 예약표를 열고 닫을 때 창 폭을 늘이고 줄인다
async function fitWindow(plannerOpen) {
  if (!IN_APP) return;
  try {
    const { getCurrentWindow, LogicalSize } = await import('@tauri-apps/api/window');
    await getCurrentWindow().setSize(new LogicalSize(plannerOpen ? RADIO_W + PLANNER_W : RADIO_W, window.innerHeight));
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
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [plannerOpen, setPlannerOpen] = useState(false);
  const [plannerClosing, setPlannerClosing] = useState(false);
  const theme = themeById(themeId);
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

  useEffect(() => {
    fitWindow(plannerOpen);
  }, [plannerOpen]);

  // 닫을 때는 서랍이 들어가는 애니메이션(0.2초)을 보여 준 뒤 치운다
  const closePlanner = useCallback(() => {
    setPlannerClosing(true);
    setTimeout(() => {
      setPlannerOpen(false);
      setPlannerClosing(false);
    }, 200);
  }, []);
  const planner = { open: plannerOpen && !plannerClosing, toggle: () => (plannerOpen ? closePlanner() : setPlannerOpen(true)) };

  // 예약표가 열려 있으면 라디오의 채널 버튼을 끌어 시간표에 놓을 수 있다(누르기만 하면 평소처럼 채널 선택)
  const plannerApi = useRef(null);
  const channelDrag = (e, channel) => {
    if (planner.open) plannerApi.current?.beginNew(e, channel);
  };
  const Radio = theme.Component;

  return (
    <div className={`stage ${plannerOpen ? 'has-planner' : ''}`}>
      <Radio radio={radio} planner={planner} channelDrag={channelDrag} onOpenSettings={() => setSettingsOpen(true)} settings={{ themes: THEMES, themeId: theme.id, onTheme: setThemeId }} />
      {plannerOpen && <Planner radio={radio} closing={plannerClosing} onClose={closePlanner} apiRef={plannerApi} />}
      {settingsOpen && <SettingsSheet themes={THEMES} themeId={theme.id} onTheme={setThemeId} onClose={() => setSettingsOpen(false)} />}
    </div>
  );
}
