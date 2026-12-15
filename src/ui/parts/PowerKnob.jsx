// 두 칸짜리 회전 스위치(전원). 누르면 OFF ↔ ON으로 돌아가며 딸깍 소리가 난다.
import { tick } from './tick.js';

export default function PowerKnob({ on, onToggle, className = '' }) {
  return (
    <button
      className={`pknob ${on ? 'is-on' : ''} ${className}`}
      onClick={() => {
        tick(0.06);
        onToggle();
      }}
      aria-pressed={on}
      aria-label="전원"
      title="눌러서 켜기/끄기"
    >
      <span className="pknob-cap">
        <i className="pknob-mark" />
      </span>
    </button>
  );
}
