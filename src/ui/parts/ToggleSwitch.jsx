// 금속 토글 스위치(전원). 레버가 위로 서면 ON.
export default function ToggleSwitch({ on, onToggle, label = '전원' }) {
  return (
    <button className={`toggle ${on ? 'is-on' : ''}`} onClick={onToggle} aria-pressed={on} aria-label={label}>
      <span className="toggle-label">ON</span>
      <span className="toggle-nut">
        <span className="toggle-lever" />
      </span>
      <span className="toggle-label">OFF</span>
    </button>
  );
}
