// 칸이 나뉜 회전 노브(채널 선택용). 칸마다 '딸깍' 걸리고, 손을 떼면 그 칸으로 정해진다.
//  - mode 'circular': 큰 노브. 노브를 잡고 원을 그리듯 돌린다(잡은 곳 기준으로 상대 회전이라 튀지 않음)
//  - mode 'vertical': 작은 노브. 위아래로 끌기(위 = 다음 칸)
//  - 휠·방향키: 한 칸씩. 잠깐 멈추면(0.4초) 정해진다. wheel={false}면 휠로는 안 돌고 잡아야만 돈다
//  - 잡고 있는 동안 is-held(눌려 들어간 모양 등), onHold(true | false)
//  - 끝 칸을 넘겨 돌리면 노브가 몇 도(최대 8°) 더 밀렸다가 손을 떼면 튕겨 돌아오고, 넘는 순간 onLimit('lo' | 'hi')
//    큰 노브라도 가운데 근처(반지름 32% 안)를 잡으면 위아래 끌기로 바뀐다(가운데서는 원 돌리기가 너무 예민해서)
//  - 끌지 않고 누르기만 하면 onPress (예: 가운데 눌러 재생)
// angleFor(i): i번째 칸의 각도(도). 칸 간격이 고르지 않아도 된다(주파수 눈금 등).
// onAngle(deg | null): 끄는 동안 칸에 붙기 전의 연속 각도(옆 표시 막대용). 손을 떼면 null.
// outerPreview: 바깥(옆 막대 등)에서 고르는 중인 칸. 노브도 그 칸으로 돌아가 보인다.
// heavy: 무거운 다이얼(클래식 주파수 다이얼). 손이 움직인 만큼 다 돌지 않고(기어비 GEAR),
//   칸마다 멈춤쇠가 있어 다음 칸 쪽으로 DETENT만큼 밀어야 '턱' 넘어간다. 그 전까지는 노브가 버티며 조금만 기울고(LEAN),
//   넘어갈 때는 낮고 둔한 소리(clunk)
import { useEffect, useRef, useState } from 'react';
import { clunk, tick } from './tick.js';

const GEAR = 0.55;
const DETENT = 0.72; // 칸 사이의 몇 할을 밀어야 넘어가는지(0.5면 그냥 가까운 칸)
const LEAN = 0.3; // 멈춤쇠에 걸린 채 밀 때 노브가 따라 기우는 비율
const LEAN_MAX = 4; // 도

export default function StepKnob({ count, index, outerPreview = null, onCommit, onPreview, onPress, onAngle, angleFor = (i) => i * 30, mode = 'vertical', wheel = true, heavy = false, onHold, onLimit, label = '채널', className = '', children }) {
  const ref = useRef(null);
  const [preview, setPreview] = useState(null);
  const [held, setHeldState] = useState(false);
  const setHeld = (v) => {
    setHeldState(v);
    onHold?.(v);
  };
  const [stretch, setStretch] = useState(0); // 끝을 넘겨 돌린 만큼(도), 늘어나는 고무줄처럼 줄여서
  const [lean, setLean] = useState(0); // heavy: 멈춤쇠에 걸린 채 기운 만큼(도)
  const shown = preview ?? outerPreview ?? index;
  const drag = useRef(null);
  const settle = useRef(null);
  const live = useRef({ index, preview });
  live.current = { index, preview };

  const nearest = (deg) => {
    let best = 0;
    for (let i = 1; i < count; i++) if (Math.abs(angleFor(i) - deg) < Math.abs(angleFor(best) - deg)) best = i;
    return best;
  };
  const show = (i) => {
    const cur = live.current.preview ?? live.current.index;
    if (i !== cur) {
      if (heavy) clunk();
      else tick(0.04);
      onPreview?.(i);
    }
    live.current.preview = i;
    setPreview(i);
  };
  const commit = (i) => {
    setPreview(null);
    onPreview?.(null);
    if (i !== live.current.index) onCommit(i);
  };
  const stepBy = (n) => {
    const cur = live.current.preview ?? live.current.index;
    if (cur + n < 0 || cur + n > count - 1) onLimit?.(n < 0 ? 'lo' : 'hi');
    show(Math.min(count - 1, Math.max(0, cur + n)));
    clearTimeout(settle.current);
    settle.current = setTimeout(() => commit(live.current.preview ?? live.current.index), 400);
  };

  useEffect(() => {
    if (!wheel) return;
    const el = ref.current;
    const onWheel = (e) => {
      e.preventDefault();
      stepBy(e.deltaY > 0 ? -1 : 1);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  });

  const pointerAngle = (e) => {
    const r = ref.current.getBoundingClientRect();
    return (Math.atan2(e.clientX - (r.left + r.width / 2), -(e.clientY - (r.top + r.height / 2))) * 180) / Math.PI;
  };
  const onPointerDown = (e) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const r = ref.current.getBoundingClientRect();
    const fromCenter = Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2));
    const vertical = mode !== 'circular' || fromCenter < (r.width / 2) * 0.32;
    drag.current = { x: e.clientX, y: e.clientY, base: angleFor(index), acc: 0, last: pointerAngle(e), moved: false, vertical, cur: index };
    setHeld(true);
  };
  const onPointerMove = (e) => {
    const d = drag.current;
    if (!d) return;
    if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 4) return;
    d.moved = true;
    let deg;
    if (!d.vertical) {
      let a = pointerAngle(e);
      let delta = a - d.last;
      if (delta > 180) delta -= 360;
      if (delta < -180) delta += 360;
      d.acc += delta;
      d.last = a;
      deg = d.base + d.acc;
    } else {
      deg = d.base + (d.y - e.clientY) * 1.6;
    }
    if (heavy) {
      // 기어비만큼만 돌고, 다음 칸 쪽으로 DETENT 넘게 밀어야 넘어간다(넘은 뒤엔 그 칸이 새 멈춤 자리)
      deg = d.base + (deg - d.base) * GEAR;
      let cur = d.cur;
      while (cur < count - 1 && deg > angleFor(cur) + (angleFor(cur + 1) - angleFor(cur)) * DETENT) cur++;
      while (cur > 0 && deg < angleFor(cur) - (angleFor(cur) - angleFor(cur - 1)) * DETENT) cur--;
      d.cur = cur;
      setLean(Math.max(-LEAN_MAX, Math.min(LEAN_MAX, (deg - angleFor(cur)) * LEAN)));
      onAngle?.(deg);
      show(cur);
    } else {
      onAngle?.(deg);
      show(nearest(deg));
    }
    // 끝 칸 너머: 넘친 만큼의 1/4(최대 8°)만 더 돌아가 보이고, 넘는 순간 한 번 알린다
    const lo = angleFor(0);
    const hi = angleFor(count - 1);
    const over = deg < lo ? deg - lo : deg > hi ? deg - hi : 0;
    setStretch(Math.sign(over) * Math.min(Math.abs(over) * 0.25, 8));
    if (over) setLean(0);
    const side = over < -2 ? 'lo' : over > 2 ? 'hi' : null;
    if (side && side !== d.limit) onLimit?.(side);
    d.limit = side;
  };
  const onPointerUp = () => {
    const d = drag.current;
    drag.current = null;
    setHeld(false);
    setStretch(0);
    setLean(0);
    if (!d) return;
    onAngle?.(null);
    if (!d.moved) {
      onPress?.();
      return;
    }
    commit(live.current.preview ?? index);
  };
  const onKeyDown = (e) => {
    const n = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key];
    if (!n) return;
    e.preventDefault();
    stepBy(n);
  };

  return (
    <div
      ref={ref}
      className={`sknob ${heavy ? 'is-heavy' : ''} ${preview !== null ? 'is-turning' : ''} ${held ? 'is-held' : ''} ${className}`}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={1}
      aria-valuemax={count}
      aria-valuenow={shown + 1}
      title={!wheel ? '잡고 돌리기' : mode === 'circular' ? '잡고 돌리거나 휠로 넘기기' : '위아래로 끌거나 휠로 넘기기'}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={() => {
        drag.current = null;
        setHeld(false);
        setStretch(0);
        onAngle?.(null);
        setPreview(null);
      }}
      onKeyDown={onKeyDown}
    >
      {children}
      <div className="sknob-cap" style={{ transform: `rotate(${angleFor(shown) + stretch + lean}deg)` }}>
        <i className="sknob-mark" />
      </div>
    </div>
  );
}
