// 예약표: 7요일 × 24시간 시간표.
// - 라디오(왼쪽 화면)의 채널 버튼을 끌어 시간표에 놓으면, 놓은 시각의 정각부터 1시간짜리 예약이 생긴다.
// - 블록을 끌면 요일·정각 칸에 딱딱 맞춰 옮겨지고(여러 요일 반복 예약은 시간만),
//   위·아래 끝을 끌면 10분 단위로 길이가 바뀐다. 칸을 넘을 때마다 딸깍 소리가 난다.
// - 블록을 누르면 옆에 편집 카드가 뜬다(채널·시각·반복 요일·사용·삭제).
// 끌기는 HTML5 drag&drop 대신 pointer 이벤트로 한다(윈도우 Tauri에서 HTML5 드래그가 막히기 때문).
import { useEffect, useRef, useState } from 'react';
import { channelById } from '../../core/channels.js';
import { DAYS, conflicts, fromMin, toMin } from '../../core/schedule.js';
import { tick } from '../parts/tick.js';
import BlockEditor from './BlockEditor.jsx';

const HOUR = 36; // 1시간 높이(px)
const SNAP = 10; // 길이 조절 단위(분)
const MOVE_SNAP = 60; // 새로 놓기·옮기기 단위(분): 정각
const DEFAULT_LEN = 60; // 새 예약 기본 길이(분)
const DAY_MIN = 1440;

const snap = (m) => Math.round(m / SNAP) * SNAP;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export default function Planner({ radio, closing, onClose, apiRef }) {
  const { channels, schedule, saveEntry, removeEntry, autoSlot } = radio;
  const [selected, setSelected] = useState(null); // 편집 카드가 열린 예약 id
  const [drag, setDragState] = useState(null);
  const dragRef = useRef(null);
  const scheduleRef = useRef(schedule);
  scheduleRef.current = schedule;
  const scrollRef = useRef(null);
  const gridRef = useRef(null);
  const now = useNow();
  const today = now.getDay();
  const nowMin = now.getHours() * 60 + now.getMinutes();

  const setDrag = (d) => {
    dragRef.current = d;
    setDragState(d);
  };

  // 처음 열 때 지금 시각 두 시간 전쯤으로 스크롤
  useEffect(() => {
    scrollRef.current.scrollTop = Math.max(0, ((nowMin - 120) / 60) * HOUR);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && (selected ? setSelected(null) : onClose());
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selected, onClose]);

  // 화면 좌표 → { day, min } (시간표 밖이면 null)
  const locate = (x, y) => {
    const r = gridRef.current.getBoundingClientRect();
    if (x < r.left || x > r.right || y < r.top || y > r.bottom) return null;
    return { day: clamp(Math.floor((x - r.left) / (r.width / 7)), 0, 6), min: ((y - r.top) / HOUR) * 60 };
  };

  // 끌기 중 포인터 위치로 후보 예약 계산
  const compute = (d, x, y) => {
    const pos = locate(x, y);
    let cand = d.cand;
    if (d.kind === 'new') {
      if (!pos) cand = null;
      else {
        const start = clamp(Math.floor(pos.min / MOVE_SNAP) * MOVE_SNAP, 0, DAY_MIN - DEFAULT_LEN);
        cand = { days: [pos.day], start: fromMin(start), end: fromMin(start + DEFAULT_LEN) };
      }
    } else if (pos) {
      const e = d.entry;
      const s0 = toMin(e.start);
      const t0 = toMin(e.end);
      if (d.kind === 'move') {
        const len = t0 - s0;
        const start = clamp(Math.round((pos.min - d.grab) / MOVE_SNAP) * MOVE_SNAP, 0, DAY_MIN - len);
        const days = e.days.length === 1 ? [pos.day] : e.days;
        cand = { days, start: fromMin(start), end: fromMin(start + len) };
      } else if (d.kind === 'top') {
        cand = { days: e.days, start: fromMin(clamp(snap(pos.min), 0, t0 - SNAP)), end: e.end };
      } else if (d.kind === 'bottom') {
        cand = { days: e.days, start: e.start, end: fromMin(clamp(snap(pos.min), s0 + SNAP, DAY_MIN)) };
      }
    }
    const valid = !!cand && !conflicts(scheduleRef.current, cand, d.entry?.id);
    return { ...d, x, y, cand, valid };
  };

  // 시간표 안쪽 위·아래 가장자리에 머물 때만 자동 스크롤. 바깥(라디오)에서 끌고 들어오는 길에
  // 가장자리를 스쳐 지나가며 시간표가 밀리지 않도록, 포인터가 한 번 시간표 안쪽(가장자리 밖)에
  // 들어온 뒤에만 켠다(armed).
  const edgeOf = (y) => {
    const r = scrollRef.current.getBoundingClientRect();
    if (y > r.top + 34 && y < r.top + 52) return -1;
    if (y < r.bottom && y > r.bottom - 20) return 1;
    if (y >= r.top + 52 && y <= r.bottom - 20) return 0;
    return null; // 시간표 밖
  };
  const autoScroll = (x, y, state) => {
    const r = scrollRef.current.getBoundingClientRect();
    const edge = x >= r.left && x <= r.right ? edgeOf(y) : null;
    if (edge === 0) state.armed = true;
    if (state.armed && edge) scrollRef.current.scrollTop += edge * 12;
  };

  const beginDrag = (e, init) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    const sx = e.clientX;
    const sy = e.clientY;
    let moved = false;
    const scroll = { armed: Boolean(init.entry) }; // 이미 있는 블록을 끌 때는 처음부터 시간표 안
    setDrag({ ...init, moved: false, x: sx, y: sy, cand: init.entry ? { days: init.entry.days, start: init.entry.start, end: init.entry.end } : null });

    const onMove = (ev) => {
      if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 4) return;
      moved = true;
      autoScroll(ev.clientX, ev.clientY, scroll);
      const prev = dragRef.current.cand;
      const next = compute(dragRef.current, ev.clientX, ev.clientY);
      const key = (c) => (c ? `${c.days}|${c.start}|${c.end}` : '');
      if (next.cand && key(next.cand) !== key(prev)) tick();
      setDrag({ ...next, moved: true });
    };
    const finish = (commit) => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      const d = dragRef.current;
      setDrag(null);
      if (!commit) return;
      if (!moved) {
        if (init.entry) setSelected(init.entry.id); // 누르기만 했으면 편집 카드 열기
        return;
      }
      if (!d?.cand || !d.valid) return;
      if (d.kind === 'new') {
        const id = crypto.randomUUID();
        saveEntry({ id, on: true, channel: d.channel.id, ...d.cand });
        setSelected(id); // 놓자마자 편집 카드를 열어 바로 고칠 수 있게
      } else {
        saveEntry({ ...d.entry, ...d.cand });
      }
    };
    const onUp = () => finish(true);
    const onCancel = () => finish(false);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
  };

  // 라디오 쪽 채널 버튼에서 끌기 시작할 때 App이 부른다
  if (apiRef) apiRef.current = { beginNew: (e, channel) => beginDrag(e, { kind: 'new', channel }) };

  const beginBlock = (e, entry, kind) => {
    const pos = locate(e.clientX, e.clientY);
    beginDrag(e, { kind, entry, grab: pos ? pos.min - toMin(entry.start) : 0 });
  };

  const dragging = drag?.moved ? drag : null;
  const selectedEntry = schedule.find((x) => x.id === selected);

  return (
    <aside className={`planner ${closing ? 'is-closing' : ''}`} aria-label="Schedule">
      <header className="planner-head">
        <h2>Schedule</h2>
        <button className="text-btn" onClick={onClose}>
          닫기
        </button>
      </header>

      <div className="timetable">
        <div className="tt-scroll" ref={scrollRef}>
          <div className="tt-head">
            <span />
            {DAYS.map((d, i) => (
              <span key={d} className={`tt-day ${i === today ? 'is-today' : ''} ${i === 0 ? 'sun' : ''}`}>
                {d}
              </span>
            ))}
          </div>
          <div className="tt-body" style={{ '--hour': `${HOUR}px` }}>
            <div className="tt-gutter" aria-hidden="true">
              {Array.from({ length: 24 }, (_, h) => (
                <span key={h} style={{ top: h * HOUR }}>
                  {String(h).padStart(2, '0')}
                </span>
              ))}
            </div>
            <div className="tt-grid" ref={gridRef} onPointerDown={() => setSelected(null)}>
              <div className="tt-today" style={{ left: `${(today * 100) / 7}%` }} />
              <div className="tt-now" style={{ left: `${(today * 100) / 7}%`, top: (nowMin / 60) * HOUR }} />

              {schedule.map((e) =>
                dragging?.entry?.id === e.id
                  ? null
                  : e.days.map((day) => (
                      <Block
                        key={`${e.id}-${day}`}
                        entry={e}
                        day={day}
                        className={`${selected === e.id ? 'is-selected' : ''} ${autoSlot?.id === e.id ? 'is-active' : ''} ${e.on ? '' : 'is-off'}`}
                        onPointerDown={(ev) => beginBlock(ev, e, 'move')}
                        onTop={(ev) => beginBlock(ev, e, 'top')}
                        onBottom={(ev) => beginBlock(ev, e, 'bottom')}
                      />
                    )),
              )}

              {dragging?.cand &&
                dragging.cand.days.map((day) => (
                  <Block
                    key={`preview-${day}`}
                    entry={{ ...(dragging.entry ?? { on: true, channel: dragging.channel.id }), ...dragging.cand }}
                    day={day}
                    className={`is-preview ${dragging.valid ? '' : 'is-invalid'}`}
                  />
                ))}

              {selectedEntry && !dragging && (
                <BlockEditor
                  entry={selectedEntry}
                  schedule={schedule}
                  channels={channels}
                  hour={HOUR}
                  onChange={saveEntry}
                  onDelete={() => {
                    removeEntry(selectedEntry.id);
                    setSelected(null);
                  }}
                  onClose={() => setSelected(null)}
                />
              )}
            </div>
          </div>
        </div>
      </div>

      {dragging?.kind === 'new' && (
        <div className="chip chip-ghost" data-brand={dragging.channel.brand} style={{ left: dragging.x, top: dragging.y }} aria-hidden="true">
          <i />
          <b>{dragging.channel.brand}</b>
          {dragging.channel.name}
        </div>
      )}
    </aside>
  );
}

function Block({ entry, day, className = '', onPointerDown, onTop, onBottom }) {
  const s = toMin(entry.start);
  const t = toMin(entry.end);
  const c = channelById(entry.channel);
  const h = ((t - s) / 60) * HOUR;
  return (
    <div
      className={`blk ${className} ${h < 30 ? 'is-short' : ''}`}
      data-brand={c.brand}
      style={{ left: `calc(${day} * 100% / 7)`, top: (s / 60) * HOUR, height: h }}
      onPointerDown={onPointerDown}
    >
      {onTop && <span className="blk-handle top" onPointerDown={onTop} />}
      <span className="blk-name">{c.name}</span>
      <span className="blk-time">
        {entry.start}–{entry.end}
      </span>
      {onBottom && <span className="blk-handle bottom" onPointerDown={onBottom} />}
    </div>
  );
}

function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(t);
  }, []);
  return now;
}
