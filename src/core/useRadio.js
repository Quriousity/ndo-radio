// 라디오의 상태와 동작을 한곳에 모은 훅. 디자인(테마)과 상관없이 같은 로직을 쓴다.
// 테마를 바꿔도 이 훅은 App에 그대로 있으므로 재생이 끊기지 않는다.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CHANNELS, EMPTY_CUSTOM, applyCustom, channelById, mineBank, newChannelId, readCustom, setChannelRegistry, sortByFreq, streamSrc } from './channels.js';
import { RadioPlayer } from './player.js';
import { activeEntries, activeSlot, bookFromEntries, newSchedule, readBook, withActive } from './schedule.js';
import { load, readData, save, writeData } from './storage.js';

export function useRadio() {
  // 앱을 열면 주파수가 가장 낮은 채널에서 시작한다(지금 시각에 예약이 있으면 예약 확인이 곧바로 그 채널을 튼다)
  const [channelId, setChannelId] = useState(() => sortByFreq(CHANNELS)[0].id);
  const [volume, setVolume] = useState(() => load('volume', 70));
  // 스케줄 묶음: 파일(앱) · localStorage(브라우저)에서 비동기로 읽는다. 다 읽기 전에는 null(그동안은 저장하지 않음)
  const [book, setBook] = useState(null);
  const schedule = useMemo(() => activeEntries(book), [book]); // 켜진 스케줄(하나)의 예약: 자동 재생은 이것만 따른다
  const [status, setStatus] = useState('stopped');
  const [autoSlot, setAutoSlot] = useState(null); // 예약으로 켜진 경우 그 예약
  const [now, setNow] = useState(() => new Date());

  const [player] = useState(() => new RadioPlayer(setStatus));
  // 화면이 사라질 때(개발 중 코드를 고쳐 새로 그릴 때 포함) 이 재생기의 소리를 끊는다
  useEffect(() => () => player.halt(), [player]);
  const handledKey = useRef(null); // 이미 처리한 예약 회차
  const autoKey = useRef(null); // 지금 재생이 예약으로 켜졌으면 그 회차

  // 채널 목록: 기본 목록 + 사용자가 고친 것(channels.json). 다 읽기 전에는 null(그동안은 저장하지 않음)
  const [custom, setCustom] = useState(null);
  const channels = useMemo(() => {
    const list = applyCustom(custom ?? EMPTY_CUSTOM);
    setChannelRegistry(list); // channelById가 고친 목록을 보게
    return list;
  }, [custom]);

  const channel = channelById(channelId);
  const on = status !== 'stopped';
  const live = useRef({ channelId, on });
  live.current = { channelId, on };

  useEffect(() => {
    let alive = true;
    readData('schedules').then((data) => {
      if (!alive) return;
      // 처음 실행: 예전 저장(localStorage 'ndo.schedule')이 있으면 'Schedule 1'로 옮겨 온다
      setBook(readBook(data) ?? bookFromEntries(load('schedule', [])));
    });
    return () => {
      alive = false;
    };
  }, []);
  useEffect(() => {
    let alive = true;
    readData('channels').then((data) => alive && setCustom(readCustom(data)));
    return () => {
      alive = false;
    };
  }, []);
  const customLoaded = useRef(false);
  useEffect(() => {
    if (!custom) return;
    if (!customLoaded.current) {
      customLoaded.current = true;
      return;
    }
    writeData('channels', custom);
  }, [custom]);
  const loaded = useRef(false);
  useEffect(() => {
    if (!book) return;
    if (!loaded.current) {
      loaded.current = true; // 방금 읽어 온 그대로면 다시 쓰지 않는다
      return;
    }
    writeData('schedules', book);
  }, [book]);
  useEffect(() => {
    save('volume', volume);
    player.setVolume(volume / 100);
  }, [volume, player]);

  const start = useCallback(
    (id) => {
      setChannelId(id);
      player.start(channelById(id));
    },
    [player],
  );

  // 사용자가 직접 조작하면 예약 재생 상태에서 벗어난다(예약 종료 시각에 꺼지지 않음).
  const leaveAuto = () => {
    autoKey.current = null;
    setAutoSlot(null);
  };
  const toggle = () => {
    leaveAuto();
    if (on) player.stop();
    else start(channelId);
  };
  const pick = (id) => {
    if (id === channelId && on) return;
    leaveAuto();
    start(id);
  };
  // 채널만 고르기: 켜져 있으면 바로 그 채널로, 꺼져 있으면 재생하지 않고 선택만 바꾼다(다이얼 돌리기 등)
  const select = (id) => (on ? pick(id) : setChannelId(id));

  // 예약 확인: 5초마다
  useEffect(() => {
    const tick = () => {
      const d = new Date();
      setNow(d);
      const slot = activeSlot(schedule, d);
      if (slot) {
        if (handledKey.current !== slot.key) {
          // 바로 이어지는 예약이 같은 채널이면 끊지 않고 이어서 재생
          const continuing = autoKey.current && live.current.on && live.current.channelId === slot.entry.channel;
          handledKey.current = slot.key;
          autoKey.current = slot.key;
          setAutoSlot(slot.entry);
          if (!continuing) start(slot.entry.channel);
        }
      } else if (autoKey.current) {
        autoKey.current = null;
        setAutoSlot(null);
        player.stop();
      }
    };
    tick();
    const t = setInterval(tick, 5000);
    return () => clearInterval(t);
  }, [schedule, start, player]);

  // 자동 재생이 막히면 아무 곳이나 한 번 눌러서 이어 재생
  useEffect(() => {
    if (status !== 'blocked') return;
    const go = () => player.resume();
    window.addEventListener('pointerdown', go, { once: true });
    return () => window.removeEventListener('pointerdown', go);
  }, [status, player]);

  // 스페이스바: 켜기/끄기 (입력칸·버튼·다이얼에 초점이 있을 때는 제외)
  const toggleRef = useRef(toggle);
  toggleRef.current = toggle;
  useEffect(() => {
    const onKey = (e) => {
      if (e.code !== 'Space' || /INPUT|SELECT|BUTTON|TEXTAREA/.test(e.target.tagName) || e.target.getAttribute?.('role') === 'slider') return;
      e.preventDefault();
      toggleRef.current();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // 스케줄 · 예약 고치기. 예약은 id로 찾아 그 자리에서 바꾸고, 새 예약은 scheduleId 스케줄에 넣는다
  const editSchedules = (fn) => setBook((b) => (b ? withActive({ ...b, schedules: fn(b.schedules) }) : b));
  const setActiveSchedule = (id) => setBook((b) => (b && b.active !== id ? { ...b, active: id } : b));
  const saveEntry = (entry, scheduleId) =>
    editSchedules((list) => {
      const owner = list.find((s) => s.entries.some((e) => e.id === entry.id))?.id ?? scheduleId;
      return list.map((s) =>
        s.id !== owner ? s : { ...s, entries: s.entries.some((e) => e.id === entry.id) ? s.entries.map((e) => (e.id === entry.id ? entry : e)) : [...s.entries, entry] },
      );
    });
  const removeEntry = (id) => editSchedules((list) => list.map((s) => ({ ...s, entries: s.entries.filter((e) => e.id !== id) })));
  const toggleEntry = (id) => editSchedules((list) => list.map((s) => ({ ...s, entries: s.entries.map((e) => (e.id === id ? { ...e, on: !e.on } : e)) })));
  const addSchedule = () => {
    const s = newSchedule(book?.schedules ?? []);
    editSchedules((list) => [...list, s]);
    return s.id;
  };
  const renameSchedule = (id, name) => editSchedules((list) => list.map((s) => (s.id === id ? { ...s, name } : s)));
  const removeSchedule = (id) => editSchedules((list) => list.filter((s) => s.id !== id));

  // 채널 고치기 · 지우기 · 더하기 · 초기화. fields = { brand, name, freq, am, url }
  const editCustom = (fn) => setCustom((c) => fn(c ?? EMPTY_CUSTOM));
  const saveChannel = (id, fields) => {
    const { brand, name, url } = fields;
    const tune = { ...(fields.freq ? { freq: fields.freq } : {}), ...(fields.am ? { am: fields.am } : {}) };
    if (!id) {
      const c = { id: newChannelId(), bank: mineBank, brand, name, ...tune, src: streamSrc(url) };
      editCustom((x) => ({ ...x, added: [...x.added, c] }));
      return c.id;
    }
    editCustom((x) => {
      const mine = x.added.find((c) => c.id === id);
      if (mine) {
        const { freq, am, ...rest } = mine; // eslint-disable-line no-unused-vars
        return { ...x, added: x.added.map((c) => (c.id === id ? { ...rest, brand, name, ...tune, src: url ? streamSrc(url) : c.src } : c)) };
      }
      return { ...x, edits: { ...x.edits, [id]: { brand, name, freq: tune.freq ?? '', am: tune.am ?? '', ...(url ? { url } : {}) } } };
    });
    return id;
  };
  const removeChannel = (id) =>
    editCustom((x) => {
      if (x.added.some((c) => c.id === id)) return { ...x, added: x.added.filter((c) => c.id !== id) };
      const { [id]: _drop, ...edits } = x.edits; // eslint-disable-line no-unused-vars
      return { ...x, edits, removed: [...new Set([...x.removed, id])] };
    });
  const resetChannels = () => setCustom(EMPTY_CUSTOM);
  // 지금 채널이 목록에서 빠지면 목록 맨 앞 채널로(켜져 있으면 그 채널을 튼다)
  useEffect(() => {
    if (!custom || channels.some((c) => c.id === channelId)) return;
    const first = sortByFreq(channels)[0];
    if (!first) return;
    if (live.current.on) start(first.id);
    else setChannelId(first.id);
  }, [custom, channels, channelId, start]);

  return {
    channels,
    saveChannel,
    removeChannel,
    resetChannels,
    channelsEdited: !!custom && (custom.added.length > 0 || custom.removed.length > 0 || Object.keys(custom.edits).length > 0),
    channel,
    channelId,
    status,
    on,
    volume,
    setVolume,
    toggle,
    pick,
    select,
    now,
    schedule,
    schedules: book?.schedules ?? [],
    activeScheduleId: book?.active ?? null,
    setActiveSchedule,
    schedulesReady: !!book,
    autoSlot,
    saveEntry,
    removeEntry,
    toggleEntry,
    addSchedule,
    renameSchedule,
    removeSchedule,
  };
}
