// 음량 노브. 마우스 조작은 오디오 장비 소프트웨어의 관례를 따른다:
//  - 위아래로 끌기(위 = 크게). 끝에서 끝까지 약 150px. Shift를 누르면 미세 조정
//  - 휠: 2씩, 방향키: 5씩, Home/End: 최소/최대, 더블클릭: 기본값으로
//  - 10 단위를 넘을 때 딸깍 소리
//  - 노브 둘레에 호(270°)가 값만큼 차오른다(숫자 대신 양으로). 조작하는 동안과 그 뒤 잠깐만 보인다(.is-active)
import { useEffect, useRef, useState } from 'react';
import { tick } from './tick.js';

const SWEEP = 270;
const PX_FULL = 150;

// 둘레 호: viewBox 100 기준, 중심 (50, 50), 12시 = 0°
const at = (deg, r) => [50 + r * Math.sin((deg * Math.PI) / 180), 50 - r * Math.cos((deg * Math.PI) / 180)];
const arc = (a0, a1, r) => {
  const [x0, y0] = at(a0, r);
  const [x1, y1] = at(a1, r);
  return `M${x0} ${y0} A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1} ${y1}`;
};

export default function Knob({ value, onChange, label = '음량', min = 0, max = 100, defaultValue = 70, className = '' }) {
  const ref = useRef(null);
  const drag = useRef(null);
  const valueRef = useRef(value);
  valueRef.current = value;
  const [active, setActive] = useState(false);
  const hideTimer = useRef(null);

  const angle = -SWEEP / 2 + ((value - min) / (max - min)) * SWEEP;

  const flash = () => {
    setActive(true);
    clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => setActive(false), 900);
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

  // 휠은 페이지 스크롤을 막아야 해서 passive:false로 직접 등록
  useEffect(() => {
    const el = ref.current;
    const onWheel = (e) => {
      e.preventDefault();
      set(valueRef.current - Math.sign(e.deltaY) * 2);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  });

  const onPointerDown = (e) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { y: e.clientY, v: value };
    flash();
  };
  const onPointerMove = (e) => {
    const d = drag.current;
    if (!d) return;
    const perPx = ((max - min) / PX_FULL) * (e.shiftKey ? 0.25 : 1);
    set(d.v + (d.y - e.clientY) * perPx);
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
      className={`knob ${active ? 'is-active' : ''} ${className}`}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      title="위아래로 끌거나 휠로 조절 · 더블클릭하면 기본값"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onDoubleClick={() => set(defaultValue)}
      onKeyDown={onKeyDown}
    >
      <svg className="knob-meter" viewBox="0 0 100 100" aria-hidden="true">
        <path className="knob-meter-track" d={arc(-SWEEP / 2, SWEEP / 2, 46)} />
        {value > min && <path className="knob-meter-fill" d={arc(-SWEEP / 2, angle, 46)} />}
      </svg>
      <div className="knob-skirt" style={{ transform: `rotate(${angle}deg)` }}>
        <div className="knob-cap">
          <i className="knob-mark" />
        </div>
      </div>
    </div>
  );
}
