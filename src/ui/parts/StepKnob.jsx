// 칸이 나뉜 회전 노브(채널 선택용). 칸마다 '딸깍' 걸리고, 손을 떼면 그 칸으로 정해진다.
//  - mode 'circular': 큰 노브. 노브를 잡고 원을 그리듯 돌린다(잡은 곳 기준으로 상대 회전이라 튀지 않음)
//  - mode 'vertical': 작은 노브. 위아래로 끌기(위 = 다음 칸)
//  - 휠·방향키: 한 칸씩. 잠깐 멈추면(0.4초) 정해진다
//    큰 노브라도 가운데 근처(반지름 32% 안)를 잡으면 위아래 끌기로 바뀐다(가운데서는 원 돌리기가 너무 예민해서)
//  - 끌지 않고 누르기만 하면 onPress (예: 가운데 눌러 재생)
// angleFor(i): i번째 칸의 각도(도). 칸 간격이 고르지 않아도 된다(주파수 눈금 등).
// onAngle(deg | null): 끄는 동안 칸에 붙기 전의 연속 각도(옆 표시 막대용). 손을 떼면 null.
// outerPreview: 바깥(옆 막대 등)에서 고르는 중인 칸. 노브도 그 칸으로 돌아가 보인다.
import { useEffect, useRef, useState } from 'react';
import { tick } from './tick.js';

export default function StepKnob({ count, index, outerPreview = null, onCommit, onPreview, onPress, onAngle, angleFor = (i) => i * 30, mode = 'vertical', label = '채널', className = '', children }) {
  const ref = useRef(null);
  const [preview, setPreview] = useState(null);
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
      tick(0.04);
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
    show(Math.min(count - 1, Math.max(0, cur + n)));
    clearTimeout(settle.current);
    settle.current = setTimeout(() => commit(live.current.preview ?? live.current.index), 400);
  };

  useEffect(() => {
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
    drag.current = { x: e.clientX, y: e.clientY, base: angleFor(index), acc: 0, last: pointerAngle(e), moved: false, vertical };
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
    onAngle?.(deg);
    show(nearest(deg));
  };
  const onPointerUp = () => {
    const d = drag.current;
    drag.current = null;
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
      className={`sknob ${preview !== null ? 'is-turning' : ''} ${className}`}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={1}
      aria-valuemax={count}
      aria-valuenow={shown + 1}
      title={mode === 'circular' ? '잡고 돌리거나 휠로 넘기기' : '위아래로 끌거나 휠로 넘기기'}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={() => {
        drag.current = null;
        onAngle?.(null);
        setPreview(null);
      }}
      onKeyDown={onKeyDown}
    >
      {children}
      <div className="sknob-cap" style={{ transform: `rotate(${angleFor(shown)}deg)` }}>
        <i className="sknob-mark" />
      </div>
    </div>
  );
}
