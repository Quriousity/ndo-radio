// 예약 항목: { id, on, days: [0..6](0=일), start: 'HH:MM', end: 'HH:MM', channel }
// end는 '24:00'까지 쓸 수 있다. 예전 방식의 자정 넘김 예약(end < start)도 계산은 되지만,
// 예약표에서는 normalize()로 두 개(그날 ~24:00, 다음 날 00:00~)로 나눠 쓴다.
export const DAYS = ['일', '월', '화', '수', '목', '금', '토'];

export const toMin = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};
export const fromMin = (min) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;

// 자정을 넘는 예약을 두 개로 나눈다.
export function normalize(entries) {
  return entries.flatMap((e) => {
    if (toMin(e.end) >= toMin(e.start) || e.end === '00:00') return [e.end === '00:00' && e.start !== '00:00' ? { ...e, end: '24:00' } : e];
    return [
      { ...e, end: '24:00' },
      { ...e, id: `${e.id}-n`, start: '00:00', days: e.days.map((d) => (d + 1) % 7) },
    ];
  });
}

// 같은 요일에 시간이 겹치는 다른 예약이 있으면 true
export function conflicts(entries, cand, ignoreId) {
  const s = toMin(cand.start);
  const t = toMin(cand.end);
  return entries.some(
    (x) => x.id !== ignoreId && x.days.some((d) => cand.days.includes(d)) && toMin(x.start) < t && s < toMin(x.end),
  );
}
const dateKey = (d) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

// 지금 재생해야 하는 예약. key는 "이 예약의 이번 회차"를 뜻한다(같은 회차를 두 번 켜지 않게).
export function activeSlot(entries, now) {
  const day = now.getDay();
  const min = now.getHours() * 60 + now.getMinutes();
  for (const e of entries) {
    if (!e.on || !e.days.length) continue;
    const s = toMin(e.start);
    const t = toMin(e.end);
    if (s === t) continue;
    if (s < t) {
      if (e.days.includes(day) && min >= s && min < t) return { entry: e, key: `${e.id}@${dateKey(now)}@${e.start}` };
    } else {
      if (e.days.includes(day) && min >= s) return { entry: e, key: `${e.id}@${dateKey(now)}@${e.start}` };
      const y = new Date(now);
      y.setDate(y.getDate() - 1);
      if (e.days.includes(y.getDay()) && min < t) return { entry: e, key: `${e.id}@${dateKey(y)}@${e.start}` };
    }
  }
  return null;
}

// 다음에 시작할 예약 { entry, when: '오늘'|'내일'|'수요일' }
// ── 스케줄 묶음(파일 schedules.json) ──
// { version: 1, active: 켜진 스케줄 id, schedules: [{ id, name, entries: [예약 항목 …] }] }
// 스케줄은 시간표 한 벌. 켜진 스케줄(active, 마지막으로 펼친 것) 하나의 예약만 동작하고,
// 시간 겹침도 그 스케줄 안에서만 본다.
export const BOOK_VERSION = 1;

// 기본 이름은 영어(Schedule 1, 2 …). 예전 기본 이름 '스케줄 N'도 번호를 이어 센다
const DEFAULT_NAME = /^(?:Schedule|스케줄) (\d+)$/;
export function nextScheduleName(schedules) {
  const used = schedules.map((s) => Number(DEFAULT_NAME.exec(s.name)?.[1] ?? 0));
  return `Schedule ${Math.max(0, ...used) + 1}`;
}

export const newSchedule = (schedules = []) => ({ id: crypto.randomUUID(), name: nextScheduleName(schedules), entries: [] });

// 파일 내용을 지금 형태로 맞춘다. 알아볼 수 없으면 null
export function readBook(data) {
  if (!data || typeof data !== 'object' || !Array.isArray(data.schedules)) return null;
  const book = {
    version: BOOK_VERSION,
    active: typeof data.active === 'string' ? data.active : null,
    schedules: data.schedules
      .filter((s) => s && typeof s.id === 'string')
      .map((s) => ({
        id: s.id,
        name: String(s.name ?? 'Schedule').replace(/^스케줄 (\d+)$/, 'Schedule $1'), // 예전 기본 이름은 영어로
        entries: normalize(Array.isArray(s.entries) ? s.entries : []),
      })),
  };
  return withActive(book);
}

// 켜진 스케줄(한 번에 하나): 없거나 지워졌으면 맨 앞 스케줄
export const withActive = (book) => (book.schedules.some((s) => s.id === book.active) ? book : { ...book, active: book.schedules[0]?.id ?? null });
export const activeEntries = (book) => book?.schedules.find((s) => s.id === book.active)?.entries ?? [];

// 예전 방식(예약 목록 하나)을 'Schedule 1'로 옮긴다
export const bookFromEntries = (entries) => withActive({
  version: BOOK_VERSION,
  active: null,
  schedules: [{ id: crypto.randomUUID(), name: 'Schedule 1', entries: normalize(entries) }],
});
