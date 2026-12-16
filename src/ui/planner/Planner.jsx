// 예약표: 스케줄(시간표 한 벌) 목록. 이름표만 줄지어 있고, 누르면 그 아래로 접힌 시간표 종이가 펼쳐진다(PaperFold).
// - 한 번에 하나만 펼친다. 다른 이름표를 누르면 펼친 것은 접히고 그것이 펼쳐진다. 펼친 이름표를 다시 누르면 접힌다
// - 펼친 시간표에서 빈 칸을 누르면 그 시각 정각부터 1시간짜리 예약이 생기고(채널은 지금 라디오 채널) 편집 카드가 열린다.
//   채널 목록의 채널을 끌어다 놓아도 된다. 블록은 끌어 옮기고, 위 · 아래 끝을 끌어 길이를 바꾸고, 누르면 편집 카드
// - 이름표의 연필(펼친 이름표는 늘 보이고, 나머지는 올리면 보임): 누르면 이름 바꾸기(Enter 확정 · Esc 취소)와 휴지통(누르면 바로 삭제)
// - 맨 아래 + : 새 스케줄을 만들고 바로 펼쳐 이름 입력. 새 이름표는 게시판에 나무판을 붙이듯 '툭' 내려앉는다
// - 예약이 하나도 없는 스케줄은 아직 다듬지 않은 판처럼 옅게 보인다
// - 켜 둔 예약은 어느 스케줄에 있든 모두 동작한다. 그래서 펼친 시간표에는 다른 스케줄의 예약도 옅게 보이고(겹침 확인용), 겹치게 놓을 수 없다
// 시간표: 7요일 × 24시간.
// - 라디오(왼쪽 화면)의 채널 버튼을 끌어 시간표에 놓으면, 놓은 시각의 정각부터 1시간짜리 예약이 생긴다.
// - 블록을 끌면 요일·정각 칸에 딱딱 맞춰 옮겨지고(여러 요일 반복 예약은 시간만),
//   위·아래 끝을 끌면 10분 단위로 길이가 바뀐다. 칸을 넘을 때마다 딸깍 소리가 난다.
// - 블록을 누르면 옆에 편집 카드가 뜬다(채널·시각·반복 요일·사용·삭제).
// 끌기는 HTML5 drag&drop 대신 pointer 이벤트로 한다(윈도우 Tauri에서 HTML5 드래그가 막히기 때문).
import { PencilLine, Plus, Trash2 } from 'lucide-react'; // 아이콘 세트(Lucide): 선 굵기 · 모서리가 고른 한 벌
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { channelById } from '../../core/channels.js';
import { DAYS, conflicts, fromMin, toMin } from '../../core/schedule.js';
import { crumple, scribble, thud, tick } from '../parts/tick.js';
import PaperFold from './PaperFold.jsx';

const HOUR = 36; // 1시간 높이(px)
const SNAP = 10; // 길이 조절 단위(분)
const MOVE_SNAP = 60; // 새로 놓기·옮기기 단위(분): 정각
const DEFAULT_LEN = 60; // 새 예약 기본 길이(분)
const DAY_MIN = 1440;

const snap = (m) => Math.round(m / SNAP) * SNAP;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export default function Planner({ radio, closing, onClose, apiRef }) {
  const { schedules, schedulesReady, activeScheduleId, setActiveSchedule, saveEntry: saveTo, removeEntry, autoSlot, addSchedule, renameSchedule, removeSchedule } = radio;
  // 펼친 스케줄. 펼치면 그 스케줄이 켜진다(예약 재생은 켜진 스케줄 하나만 따름). 서랍을 열면 켜진 스케줄이 펼쳐져 있다
  const [openId, setOpenId] = useState(activeScheduleId);
  const activeBook = schedules.find((s) => s.id === activeScheduleId);
  const [renaming, setRenaming] = useState(null); // 이름 바꾸는 중인 스케줄
  const [fresh, setFresh] = useState(null); // 방금 붙인 스케줄(내려앉는 움직임)
  const openBook = schedules.find((s) => s.id === openId);
  const entries = openBook?.entries ?? [];
  const saveEntry = (entry) => saveTo(entry, openId);
  const booksRef = useRef(null);
  const [drag, setDragState] = useState(null);
  const dragRef = useRef(null);
  // 겹침은 펼친 스케줄 안에서만 본다(스케줄은 한 번에 하나만 켜므로 다른 스케줄과는 상관없음)
  const scheduleRef = useRef(entries);
  scheduleRef.current = entries;
  const scrollRef = useRef(null);
  const gridRef = useRef(null);
  const now = useNow();
  const today = now.getDay();
  const nowMin = now.getHours() * 60 + now.getMinutes();

  const setDrag = (d) => {
    dragRef.current = d;
    setDragState(d);
  };

  // 시간표를 펼칠 때 지금 시각 두 시간 전쯤으로 스크롤
  useLayoutEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = Math.max(0, ((nowMin - 120) / 60) * HOUR);
  }, [openId]); // eslint-disable-line react-hooks/exhaustive-deps
  // 지운 스케줄이 펼쳐져 있었으면 접기
  useEffect(() => {
    if (openId && schedulesReady && !openBook) setOpenId(null);
  }, [openId, openBook, schedulesReady]);

  const toggleBook = (id) => {
    tick(0.04);
    setRenaming(null);
    if (openId !== id) setActiveSchedule(id);
    setOpenId((cur) => (cur === id ? null : id));
  };
  // 스케줄을 늦게 읽어 왔으면(처음 열 때) 켜진 스케줄을 펼친다
  const seeded = useRef(openId !== null);
  useEffect(() => {
    if (seeded.current || !activeScheduleId) return;
    seeded.current = true;
    setOpenId(activeScheduleId);
  }, [activeScheduleId]);
  const add = () => {
    const id = addSchedule();
    thud(0.08);
    setFresh(id);
    setActiveSchedule(id);
    setOpenId(id);
    setRenaming(id);
  };
  // 다 펼쳤을 때 시간표 종이 높이: 목록 칸 높이 - 이름표들 - + 단추 - 사이 간격
  const measure = useCallback(() => {
    const el = booksRef.current;
    if (!el) return 0;
    const used = [...el.querySelectorAll('.book-tab, .book-add')].reduce((sum, c) => {
      const cs = getComputedStyle(c);
      return sum + c.offsetHeight + parseFloat(cs.marginTop) + parseFloat(cs.marginBottom);
    }, 0);
    return Math.max(0, el.clientHeight - used);
  }, []);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  // 화면 좌표 → { day, min } (시간표 밖이면 null)
  const locate = (x, y) => {
    const r = gridRef.current.getBoundingClientRect();
    if (x < r.left || x > r.right || y < r.top || y > r.bottom) return null;
    return { day: clamp(Math.floor((x - r.left) / (r.width / 7)), 0, 6), min: ((y - r.top) / HOUR) * 60 };
  };

  // 보이는 시간표(스크롤 창) 밖인지
  const outside = (x, y) => {
    const r = scrollRef.current.getBoundingClientRect();
    return x < r.left || x > r.right || y < r.top || y > r.bottom;
  };

  // 끌기 중 포인터 위치로 후보 예약 계산. 놓인 예약을 시간표 밖으로 끌어내면 out(놓으면 삭제)
  const compute = (d, x, y) => {
    const out = d.kind === 'move' && outside(x, y);
    const pos = out ? null : locate(x, y);
    let cand = out ? null : d.cand;
    let blocked = false;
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
      } else {
        // 늘리고 줄이기: 옆 예약에 닿으면 더 못 넘어가고 거기서 멈춘다(blocked — 닿는 순간 둔탁한 소리)
        const free = (c) => !conflicts(scheduleRef.current, c, e.id);
        if (d.kind === 'top') {
          const want = clamp(snap(pos.min), 0, t0 - SNAP);
          let start = want;
          while (start < s0 && !free({ days: e.days, start: fromMin(start), end: e.end })) start += SNAP;
          blocked = start !== want;
          cand = { days: e.days, start: fromMin(start), end: e.end };
        } else if (d.kind === 'bottom') {
          const want = clamp(snap(pos.min), s0 + SNAP, DAY_MIN);
          let end = want;
          while (end > t0 && !free({ days: e.days, start: e.start, end: fromMin(end) })) end -= SNAP;
          blocked = end !== want;
          cand = { days: e.days, start: e.start, end: fromMin(end) };
        } else {
          // 옆 손잡이: 잡은 블록이 속한 이어진 요일 묶음(run)의 끝을 하루씩 늘리고 줄인다(하루 넘을 때마다 딸깍).
          // 늘릴 때는 하루씩 더해 보며 겹치는 요일 앞에서 멈춘다
          const [a, b] = d.run;
          const rest = e.days.filter((x) => x < a || x > b);
          const make = (lo, hi) => {
            const days = new Set(rest);
            for (let x = lo; x <= hi; x++) days.add(x);
            return { days: [...days].sort((p, q) => p - q), start: e.start, end: e.end };
          };
          let lo = a;
          let hi = b;
          if (d.kind === 'left') {
            const want = Math.min(pos.day, b);
            if (want >= a) lo = want;
            else while (lo > want && free(make(lo - 1, hi))) lo -= 1;
            blocked = lo !== want;
          } else {
            const want = Math.max(pos.day, a);
            if (want <= b) hi = want;
            else while (hi < want && free(make(lo, hi + 1))) hi += 1;
            blocked = hi !== want;
          }
          cand = make(lo, hi);
        }
      }
    }
    if (blocked && !d.blocked) thud(0.07); // 옆 예약에 막 닿았다
    const valid = !!cand && !conflicts(scheduleRef.current, cand, d.entry?.id);
    return { ...d, x, y, cand, valid, out, blocked };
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
      if (next.out !== dragRef.current.out && next.out) tick(0.03); // 시간표 밖으로 나가는 순간 살짝 딸깍
      setDrag({ ...next, moved: true });
    };
    const finish = (commit) => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      const d = dragRef.current;
      setDrag(null);
      if (!commit || !moved) return; // 누르기만 한 건 아무 일도 없다
      if (d?.out) {
        // 시간표 밖에 놓으면 그 예약을 구겨 버린다(여러 요일 예약이면 전부)
        crumple();
        removeEntry(d.entry.id);
        return;
      }
      if (!d?.cand || !d.valid) return;
      if (d.kind === 'new') {
        const id = crypto.randomUUID();
        scribble(); // 종이에 펜으로 적어 넣는 소리
        saveEntry({ id, on: true, channel: d.channel.id, ...d.cand });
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

  // 라디오 쪽 채널 버튼에서 끌기 시작할 때 App이 부른다(펼친 시간표가 없으면 놓을 곳이 없으니 무시)
  if (apiRef) apiRef.current = { beginNew: (e, channel) => openId && gridRef.current && beginDrag(e, { kind: 'new', channel }) };

  const beginBlock = (e, entry, kind, day) => {
    const pos = locate(e.clientX, e.clientY);
    // 잡은 요일이 들어 있는 이어진 요일 묶음 [첫날, 끝날]
    let a = day;
    let b = day;
    while (entry.days.includes(a - 1)) a -= 1;
    while (entry.days.includes(b + 1)) b += 1;
    beginDrag(e, { kind, entry, run: [a, b], grab: pos ? pos.min - toMin(entry.start) : 0 });
  };

  const dragging = drag?.moved ? drag : null;

  const timetable = (
    <div className="timetable">
      <div className="tt-scroll" ref={scrollRef}>
        <div className="tt-head">
          <span />
          {DAYS.map((d, i) => (
            <span key={d} className={`tt-day ${i === today ? 'is-today' : ''} ${i === 0 ? 'sun' : i === 6 ? 'sat' : ''}`}>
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
          {/* 예약은 채널 목록에서 끌어다 놓아 만들고, 블록을 끌어 옮기기 · 위아래(시각) · 양옆(요일)으로 고치며, 밖으로 끌어내 지운다 */}
          <div className="tt-grid" ref={gridRef}>
            <div className="tt-today" style={{ left: `${(today * 100) / 7}%` }} />
            <div className="tt-now" style={{ left: `${(today * 100) / 7}%`, top: (nowMin / 60) * HOUR }} />


            {entries.map((e) =>
              dragging?.entry?.id === e.id
                ? null
                : e.days.map((day) => (
                    <Block
                      key={`${e.id}-${day}`}
                      entry={e}
                      day={day}
                      className={`${autoSlot?.id === e.id ? 'is-active' : ''} ${e.on ? '' : 'is-off'}`}
                      onPointerDown={(ev) => beginBlock(ev, e, 'move', day)}
                      onTop={(ev) => beginBlock(ev, e, 'top', day)}
                      onBottom={(ev) => beginBlock(ev, e, 'bottom', day)}
                      onLeft={(ev) => beginBlock(ev, e, 'left', day)}
                      onRight={(ev) => beginBlock(ev, e, 'right', day)}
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

          </div>
        </div>
      </div>
    </div>
  );

  return (
    <aside className={`planner ${closing ? 'is-closing' : ''}`} aria-label="Schedule">
      <div className="planner-inner">
        <header className="planner-head">
          <h2>
            Schedule
            {/* 켜진 스케줄 이름을 제목 옆에 한 번 더: 지금 어느 스케줄대로 트는지 */}
            {activeBook && (
              <span className="planner-sub" key={activeBook.id}>
                {activeBook.name}
              </span>
            )}
          </h2>
          {/* 평소엔 라디오의 Schedule 버튼(눌린 채로 있음)을 다시 눌러 닫는다. 화면을 덮어 띄울 때만 보인다 */}
          <button className="text-btn planner-close" onClick={onClose}>
            닫기
          </button>
        </header>

        <div className="books" ref={booksRef}>
          {schedules.map((book) => (
            <section key={book.id} className={`book ${openId === book.id ? 'is-open' : ''} ${activeScheduleId === book.id ? 'is-active' : ''} ${book.entries.length ? '' : 'is-blank'} ${fresh === book.id ? 'is-new' : ''}`}>
              <BookTab
                book={book}
                open={openId === book.id}
                renaming={renaming === book.id}
                onToggle={() => toggleBook(book.id)}
                onRename={(name) => {
                  if (name) renameSchedule(book.id, name);
                  setRenaming(null);
                }}
                onStartRename={() => setRenaming(book.id)}
                onDelete={() => {
                  setRenaming(null);
                  removeSchedule(book.id);
                }}
              />
              <PaperFold open={openId === book.id} measure={measure}>
                {openId === book.id && timetable}
              </PaperFold>
            </section>
          ))}
          {schedulesReady && (
            <button className="book-add" onClick={add} aria-label="새 스케줄" title="새 스케줄">
              <Plus aria-hidden="true" />
            </button>
          )}
        </div>

        {/* 끌고 다니는 칩은 body에 띄운다(서랍 밖, 라디오 위로 끌어내도 잘리지 않게) */}
        {dragging &&
          createPortal(
            <>
              {dragging?.out && (
                <div className="chip chip-ghost is-trash" data-brand={channelById(dragging.entry.channel)?.brand} style={{ left: dragging.x, top: dragging.y }} aria-hidden="true">
                  <Trash2 />
                  {channelById(dragging.entry.channel)?.name ?? '예약'}
                  <small>놓으면 삭제</small>
                </div>
              )}
              {dragging?.kind === 'new' && (
                <div className="chip chip-ghost" data-brand={dragging.channel.brand} style={{ left: dragging.x, top: dragging.y }} aria-hidden="true">
                  <i />
                  <b>{dragging.channel.brand}</b>
                  {dragging.channel.name}
                </div>
              )}
            </>,
            document.body,
          )}
      </div>
    </aside>
  );
}

// 스케줄 이름표. 평소엔 이름만, 올리면 연필 단추. 연필을 누르면 이름 입력칸 + 휴지통(누르면 바로 삭제)
function BookTab({ book, open, renaming, onToggle, onRename, onStartRename, onDelete }) {
  const [draft, setDraft] = useState(book.name);
  useEffect(() => {
    if (renaming) setDraft(book.name);
  }, [renaming, book.name]);

  if (renaming) {
    return (
      <div className="book-tab is-renaming">
        <input
          className="book-input"
          value={draft}
          autoFocus
          maxLength={24}
          aria-label="스케줄 이름"
          onFocus={(e) => e.target.select()}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') onRename(draft.trim());
            if (e.key === 'Escape') {
              e.stopPropagation();
              onRename(null);
            }
          }}
          onBlur={() => onRename(draft.trim())}
        />
        <button
          className="book-icon book-del"
          onMouseDown={(e) => e.preventDefault()} // 입력칸이 먼저 닫히지 않게
          onClick={onDelete}
          aria-label={`${book.name} 삭제`}
          title="삭제"
        >
          <Trash2 aria-hidden="true" />
        </button>
      </div>
    );
  }
  return (
    <div className="book-tab">
      <button className="book-name" onClick={onToggle} aria-expanded={open}>
        {book.name}
      </button>
      <button className="book-icon book-edit" onClick={onStartRename} aria-label={`${book.name} 이름 바꾸기`} title="이름 바꾸기">
        <PencilLine aria-hidden="true" />
      </button>
    </div>
  );
}

// 위 · 아래 손잡이는 시각, 옆 손잡이는 요일(이어진 요일 묶음의 양 끝 블록에만)
function Block({ entry, day, className = '', onPointerDown, onTop, onBottom, onLeft, onRight }) {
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
      title={className.includes('is-other') ? '다른 스케줄의 예약' : undefined}
    >
      {onTop && <span className="blk-handle top" onPointerDown={onTop} />}
      <span className="blk-name">{c.name}</span>
      <span className="blk-time">
        {entry.start}–{entry.end}
      </span>
      {onBottom && <span className="blk-handle bottom" onPointerDown={onBottom} />}
      {onLeft && !entry.days.includes(day - 1) && <span className="blk-handle left" onPointerDown={onLeft} title="옆으로 끌어 요일 늘리기 · 줄이기" />}
      {onRight && !entry.days.includes(day + 1) && <span className="blk-handle right" onPointerDown={onRight} title="옆으로 끌어 요일 늘리기 · 줄이기" />}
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
