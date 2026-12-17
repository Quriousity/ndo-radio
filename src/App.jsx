import { useCallback, useEffect, useRef, useState } from 'react';
import { IN_APP, IS_MAC, IS_TABLET, setContentHeight, setWindowFrame, setWindowTheme } from './core/appWindow.js';
import { load, save } from './core/storage.js';
import { useRadio } from './core/useRadio.js';
import { DEFAULT_THEME, SIDE_WIDTH, THEMES, themeById } from './themes/index.js';
import Planner from './ui/planner/Planner.jsx';
import Radio from './ui/Radio.jsx';

const RADIO_W = 400; // 라디오 몸체 폭
const PLANNER_W = 600; // 데스크톱 앱에서 예약표를 열 때 늘어나는 폭
const PLANNER_MIN_H = 640; // 데스크톱 앱에서 예약표가 열려 있을 때 창의 최소 높이(13인치 화면에 들어가게)

const DRAWER_MS = 300; // 예약표 서랍이 열리고 닫히는 시간(앱에서는 창 폭이 이보다 먼저 줄어든 뒤 치운다)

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
    if (IN_APP && IS_MAC) root.dataset.mac = ''; // 맥: 투명 제목줄 아래로 내용을 조금 내린다
    if (IS_TABLET) root.dataset.tablet = ''; // 안드로이드 태블릿: 웹 배치를 화면 가운데에(main.jsx에서 화면에 맞게 확대 · 축소)
  }, [flush]);

  // 데스크톱 앱: 창 높이는 라디오 몸체의 내용 높이를 따라간다(SET 판을 펼치는 동안에도).
  // 예약표가 열려 몸체가 창 높이로 늘어나 있어도 재도록, 몸체 높이 대신 마지막 칸의 아래 끝을 잰다
  useEffect(() => {
    if (!IN_APP) return;
    const el = document.querySelector('.radio');
    // 접히는 중인 SET 판(.is-closing)은 이미 없는 셈 치고 잰다 → 창이 먼저 줄어들고, 판은 그다음에 치워진다
    const measure = () => {
      const kids = [...el.children].filter((c) => !c.classList.contains('is-closing'));
      const last = kids.at(-1);
      if (!last) return;
      const pad = parseFloat(getComputedStyle(el).paddingBottom) || 0;
      setContentHeight(last.getBoundingClientRect().bottom - el.getBoundingClientRect().top + pad);
    };
    const ro = new ResizeObserver(measure);
    const watch = () => {
      ro.disconnect();
      for (const c of el.children) ro.observe(c);
      measure();
    };
    // SET 판이 붙고 떨어지거나 접히기 시작할 때
    const mo = new MutationObserver((list) => {
      if (list.some((m) => m.type === 'childList' || m.target.parentElement === el)) watch();
    });
    mo.observe(el, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    watch();
    return () => {
      ro.disconnect();
      mo.disconnect();
    };
  }, []);
  useEffect(() => {
    setWindowTheme(theme.tone);
  }, [theme.tone]);

  // 서랍을 닫기 시작하는 순간부터 창도 같이 줄어든다
  const sideW = sideOpen ? SIDE_WIDTH : 0;
  const drawerOpen = plannerOpen && !plannerClosing;
  useEffect(() => {
    setWindowFrame(sideW + RADIO_W + (drawerOpen ? PLANNER_W : 0), drawerOpen ? PLANNER_MIN_H : 0);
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
      {/* 맥 앱: 투명 제목줄 자리. 잡고 끌면 창이 움직인다 */}
      {IN_APP && IS_MAC && <div className="drag-strip" data-tauri-drag-region />}
      <Radio theme={theme} radio={radio} planner={planner} side={side} channelDrag={channelDrag} settings={{ themes: THEMES, themeId: theme.id, onTheme: setThemeId }} />
      {plannerOpen && <Planner radio={radio} closing={plannerClosing} onClose={closePlanner} apiRef={plannerApi} />}
    </div>
  );
}
