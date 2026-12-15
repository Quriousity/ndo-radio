// 예약 블록 편집 카드. 고치는 즉시 반영되고, 겹치거나 잘못된 값이면 반영하지 않고 안내만 띄운다.
import { useState } from 'react';
import { DAYS, conflicts, fromMin, toMin } from '../../core/schedule.js';
import { BANKS } from '../../core/channels.js';

const TIMES = Array.from({ length: 145 }, (_, i) => fromMin(i * 10)); // 00:00 … 24:00, 10분 단위
const QUICK = [
  { label: '평일', days: [1, 2, 3, 4, 5] },
  { label: '주말', days: [0, 6] },
  { label: '매일', days: [0, 1, 2, 3, 4, 5, 6] },
];

export default function BlockEditor({ entry, schedule, channels, hour, onChange, onDelete, onClose }) {
  const [warn, setWarn] = useState('');

  const apply = (patch) => {
    const next = { ...entry, ...patch };
    if (toMin(next.end) <= toMin(next.start)) return setWarn('끝 시각이 시작보다 늦어야 해요.');
    if (!next.days.length) return setWarn('요일을 하나 이상 골라 주세요.');
    if (conflicts(schedule, next, entry.id)) return setWarn('다른 예약과 시간이 겹쳐요.');
    setWarn('');
    onChange(next);
  };
  const toggleDay = (d) => apply({ days: entry.days.includes(d) ? entry.days.filter((x) => x !== d) : [...entry.days, d].sort() });

  // 블록 옆에 띄운다: 앞쪽 요일이면 오른쪽, 뒤쪽 요일이면 왼쪽
  const day = Math.min(...entry.days);
  const lastDay = Math.max(...entry.days);
  const side = lastDay <= 3 ? { left: `calc(${lastDay + 1} * 100% / 7 + 6px)` } : { right: `calc(${7 - day} * 100% / 7 + 6px)` };
  const top = Math.min((toMin(entry.start) / 60) * hour, 24 * hour - 300);

  return (
    <div className="blk-editor" style={{ ...side, top: Math.max(0, top) }} onPointerDown={(e) => e.stopPropagation()} role="dialog" aria-label="예약 편집">
      <select value={entry.channel} onChange={(e) => apply({ channel: e.target.value })} aria-label="채널">
        {BANKS.map((b, i) => (
          <optgroup key={b.id} label={b.name}>
            {channels
              .filter((c) => c.bank === i)
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {c.brand} {c.name}
                </option>
              ))}
          </optgroup>
        ))}
      </select>

      <div className="be-times">
        <select value={entry.start} onChange={(e) => apply({ start: e.target.value })} aria-label="시작">
          {TIMES.slice(0, -1).map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
        <span>–</span>
        <select value={entry.end} onChange={(e) => apply({ end: e.target.value })} aria-label="끝">
          {TIMES.slice(1).map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </div>

      <div className="be-label">반복</div>
      <div className="days">
        {DAYS.map((name, d) => (
          <button key={d} className={`day ${entry.days.includes(d) ? 'is-on' : ''} ${d === 0 ? 'sun' : ''}`} onClick={() => toggleDay(d)}>
            {name}
          </button>
        ))}
      </div>
      <div className="be-quick">
        {QUICK.map((q) => (
          <button key={q.label} className="text-btn" onClick={() => apply({ days: q.days })}>
            {q.label}
          </button>
        ))}
      </div>

      {warn && <p className="be-warn">{warn}</p>}

      <div className="be-actions">
        <button className={`switch ${entry.on ? 'is-on' : ''}`} onClick={() => apply({ on: !entry.on })} aria-label={entry.on ? '예약 끄기' : '예약 켜기'} />
        <span className="be-on">{entry.on ? '사용' : '꺼둠'}</span>
        <span className="spacer" />
        <button className="text-btn danger" onClick={onDelete}>
          삭제
        </button>
        <button className="solid-btn" onClick={onClose}>
          완료
        </button>
      </div>
    </div>
  );
}
