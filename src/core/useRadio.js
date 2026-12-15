// 라디오의 상태와 동작을 한곳에 모은 훅. 디자인(테마)과 상관없이 같은 로직을 쓴다.
// 테마를 바꿔도 이 훅은 App에 그대로 있으므로 재생이 끊기지 않는다.
import { useCallback, useEffect, useRef, useState } from 'react';
import { CHANNELS, channelById } from './channels.js';
import { RadioPlayer } from './player.js';
import { activeSlot, normalize } from './schedule.js';
import { load, save } from './storage.js';

export function useRadio() {
  const [channelId, setChannelId] = useState(() => load('channel', CHANNELS[0].id));
  const [volume, setVolume] = useState(() => load('volume', 70));
  const [schedule, setSchedule] = useState(() => normalize(load('schedule', [])));
  const [status, setStatus] = useState('stopped');
  const [autoSlot, setAutoSlot] = useState(null); // 예약으로 켜진 경우 그 예약
  const [now, setNow] = useState(() => new Date());

  const [player] = useState(() => new RadioPlayer(setStatus));
  const handledKey = useRef(null); // 이미 처리한 예약 회차
  const autoKey = useRef(null); // 지금 재생이 예약으로 켜졌으면 그 회차

  const channel = channelById(channelId);
  const on = status !== 'stopped';
  const live = useRef({ channelId, on });
  live.current = { channelId, on };

  useEffect(() => save('channel', channelId), [channelId]);
  useEffect(() => save('schedule', schedule), [schedule]);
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

  const saveEntry = (entry) =>
    setSchedule((list) => (list.some((e) => e.id === entry.id) ? list.map((e) => (e.id === entry.id ? entry : e)) : [...list, entry]));
  const removeEntry = (id) => setSchedule((list) => list.filter((e) => e.id !== id));
  const toggleEntry = (id) => setSchedule((list) => list.map((e) => (e.id === id ? { ...e, on: !e.on } : e)));

  return {
    channels: CHANNELS,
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
    autoSlot,
    saveEntry,
    removeEntry,
    toggleEntry,
  };
}
