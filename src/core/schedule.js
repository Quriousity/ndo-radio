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
export function nextSlot(entries, now) {
  const day = now.getDay();
  const min = now.getHours() * 60 + now.getMinutes();
  let best = null;
  for (const e of entries) {
    if (!e.on || !e.days.length || e.start === e.end) continue;
    const s = toMin(e.start);
    for (let off = 0; off <= 7; off++) {
      const d = (day + off) % 7;
      if (!e.days.includes(d) || (off === 0 && s <= min)) continue;
      const at = off * 1440 + s;
      if (!best || at < best.at) best = { entry: e, at, off, d };
      break;
    }
  }
  if (!best) return null;
  const when = best.off === 0 ? '오늘' : best.off === 1 ? '내일' : `${DAYS[best.d]}요일`;
  return { entry: best.entry, when };
}

export function describeDays(days) {
  const set = [...days].sort();
  const k = set.join('');
  if (k === '0123456') return '매일';
  if (k === '12345') return '평일';
  if (k === '06') return '주말';
  return set.map((d) => DAYS[d]).join('·');
}
