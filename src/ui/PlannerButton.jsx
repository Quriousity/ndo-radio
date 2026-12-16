// 라디오 몸체에 있는 "Schedule"(예약표) 버튼. 누르면 오른쪽으로 예약표가 펼쳐진다.
export default function PlannerButton({ open, onClick }) {
  return (
    <button className={`planner-btn ${open ? 'is-open' : ''}`} onClick={onClick} aria-expanded={open}>
      <span className="pb-title">Schedule</span>
      <span className="pb-arrow" aria-hidden="true">
        {open ? '◂' : '▸'}
      </span>
    </button>
  );
}
