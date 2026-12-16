// 접힌 종이가 펼쳐지는 칸(스케줄 시간표). 지도처럼 지그재그로 접힌 띠 몇 장이 위에서부터 펴진다.
// - 열기: 띠들이 펴지는 동안 칸이 그만큼 길어지고(flex-grow = 진행도), 다 펴지면 진짜 시간표가 그 위로 스르르 나타난다
// - 닫기: 시간표가 먼저 옅어지고 띠들이 다시 접혀 올라간다
// - 띠 n장을 접은 각도 θ는 cos θ = 진행도로 맞춘다: 접힌 뭉치의 보이는 높이가 칸 높이와 늘 같다
// - 띠마다 θ만큼 음영: 위를 보는 면은 밝게, 아래를 보는 면은 어둡게(그림자 없으면 종이가 아니라 판자처럼 보인다)
// - 펼칠 때 · 접을 때 종이 바스락 소리(tick.js rustle). 움직임 줄이기 설정이면 바로 열고 닫는다
// 판의 크기: measure()가 다 펼쳤을 때 높이(px)를 돌려준다(열고 닫기 시작할 때마다 다시 잰다).
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { rustle } from '../parts/tick.js';

const PANELS = 4;
const OPEN_MS = 720;
const CLOSE_MS = 460;
const FADE_MS = 140; // 닫을 때 시간표가 먼저 옅어지는 시간
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export default function PaperFold({ open, measure, className = '', children }) {
  const [p, setP] = useState(open ? 1 : 0); // 0 접힘 … 1 다 펼침
  const [full, setFull] = useState(0);
  const [rest, setRest] = useState(open); // 다 펴진 뒤 잠시 지나 띠를 치웠는지
  const pRef = useRef(p);
  pRef.current = p;
  const first = useRef(true);

  useLayoutEffect(() => {
    if (first.current) {
      first.current = false;
      if (open) setFull(measure());
      return;
    }
    setFull(measure());
    setRest(false);
    if (reduced()) {
      setP(open ? 1 : 0);
      if (open) setRest(true);
      return;
    }
    rustle(open ? 0.05 : 0.04);
    const from = pRef.current;
    const to = open ? 1 : 0;
    const dur = (open ? OPEN_MS : CLOSE_MS) * Math.abs(to - from);
    const delay = open ? 0 : FADE_MS;
    let raf;
    let t0 = null;
    const step = (now) => {
      t0 ??= now + delay;
      const k = dur ? Math.min(1, Math.max(0, (now - t0) / dur)) : 1;
      setP(from + (to - from) * ease(k));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  // 다 펴지면 시간표가 나타나는 동안(0.25초) 띠를 밑에 두었다가 치운다
  const settled = open && p === 1;
  useEffect(() => {
    if (!settled) return;
    const t = setTimeout(() => setRest(true), 260);
    return () => clearTimeout(t);
  }, [settled]);

  // 창 크기가 바뀌면 다시 잰다
  useEffect(() => {
    if (!open) return;
    const again = () => setFull(measure());
    window.addEventListener('resize', again);
    return () => window.removeEventListener('resize', again);
  }, [open, measure]);

  const deg = (Math.acos(Math.min(1, Math.max(0, p))) * 180) / Math.PI;
  const shade = Math.sin((deg * Math.PI) / 180);
  const h = full / PANELS;

  let stack = null;
  for (let i = PANELS - 1; i >= 0; i--) {
    // 맨 위 띠는 위 끝(이름표)에 매달려 뒤로 젖혀지고(-θ), 그 아래는 번갈아 앞(+2θ) · 뒤(-2θ)로 꺾인다
    const turn = i === 0 ? -deg : i % 2 ? 2 * deg : -2 * deg;
    stack = (
      <div
        className={`fold-panel ${i % 2 ? 'is-down' : 'is-up'} ${i === PANELS - 1 ? 'is-last' : ''}`}
        style={{ height: h, transform: `rotateX(${turn}deg)`, '--shade': shade, '--row': `${-i * h}px` }}
      >
        {stack}
      </div>
    );
  }

  return (
    <div className={`fold ${settled ? 'is-open' : ''} ${className}`} style={{ flexGrow: p }} aria-hidden={!open}>
      {!rest && p > 0 && <div className="fold-stack">{stack}</div>}
      {open && (
        <div className="fold-content" style={settled ? undefined : { height: full }}>
          {children}
        </div>
      )}
    </div>
  );
}
