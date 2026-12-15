// 납작한 홈 파인 음량 휠(휴대용 라디오 윗면에 반쯤 드러난 바퀴).
//  - 좌우로 끌기(오른쪽 = 크게). 위로 끌어도 커진다. 끝에서 끝까지 약 150px. Shift = 미세 조정
//  - 휠: 2씩, 방향키: 5씩, Home/End, 더블클릭: 기본값
//  - 홈(골)이 값에 따라 굴러가서 실제로 돌아가는 느낌. 10 단위마다 딸깍
import { useEffect, useRef, useState } from 'react';
import { tick } from './tick.js';

const PX_FULL = 150;

export default function ThumbWheel({ value, onChange, label = '음량', min = 0, max = 100, defaultValue = 70, onActive, className = '' }) {
  const ref = useRef(null);
  const drag = useRef(null);
  const valueRef = useRef(value);
  valueRef.current = value;
  const [active, setActive] = useState(false);
  const hideTimer = useRef(null);

  const flash = () => {
    setActive(true);
    onActive?.(true);
    clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => {
      setActive(false);
      onActive?.(false);
    }, 1200);
  };
  const set = (v) => {
    const next = Math.round(Math.min(max, Math.max(min, v)));
    const prev = valueRef.current;
    if (next !== prev) {
      if (Math.floor(next / 10) !== Math.floor(prev / 10) || next === min || next === max) tick(0.03);
      valueRef.current = next;
      onChange(next);
    }
    flash();
  };

  useEffect(() => {
    const el = ref.current;
    const onWheel = (e) => {
      e.preventDefault();
      const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : -e.deltaY;
      set(valueRef.current + Math.sign(d) * 2);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  });

  const onPointerDown = (e) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, v: value };
    flash();
  };
  const onPointerMove = (e) => {
    const d = drag.current;
    if (!d) return;
    const perPx = ((max - min) / PX_FULL) * (e.shiftKey ? 0.25 : 1);
    set(d.v + (e.clientX - d.x + (d.y - e.clientY)) * perPx);
  };
  const onPointerUp = () => {
    drag.current = null;
  };
  const onKeyDown = (e) => {
    const step = { ArrowUp: 5, ArrowRight: 5, ArrowDown: -5, ArrowLeft: -5, PageUp: 10, PageDown: -10 }[e.key];
    if (step) set(value + step);
    else if (e.key === 'Home') set(min);
    else if (e.key === 'End') set(max);
    else return;
    e.preventDefault();
  };

  return (
    <div
      ref={ref}
      className={`twheel ${active ? 'is-active' : ''} ${className}`}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      title="좌우로 끌거나 휠로 조절 · 더블클릭하면 기본값"
      style={{ '--roll': `${value * 1.5}px` }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onDoubleClick={() => set(defaultValue)}
      onKeyDown={onKeyDown}
    >
      <i className="twheel-ribs" />
    </div>
  );
}
