// 클래식 테마(기본): 나무 상자 탁상 라디오. 호두나무 몸체, 금색 타공 스피커 그릴(가운데 NDO Radio 로고),
// 헤어라인 금색 패널에 큰 주파수 다이얼 + 오른쪽 튜닝 표시 막대, 작은 VOL · SET · ON/OFF, 표시등(STANDBY), 프리셋 키.
// 설정은 모달 대신 몸체 안에서 연다: SET 버튼을 누르면 프리셋 키 자리가 디자인 고르기 판으로 바뀐다.
import { useEffect, useMemo, useState } from 'react';
import PlannerButton from '../../ui/PlannerButton.jsx';
import ThemePicker from '../../ui/ThemePicker.jsx';
import { tick } from '../../ui/parts/tick.js';
import Knob from '../../ui/parts/Knob.jsx';
import PowerKnob from '../../ui/parts/PowerKnob.jsx';
import TuningDial from './TuningDial.jsx';
import BankTabs, { useBank } from '../../ui/BankTabs.jsx';
import { bankSlots, freqLabel, onFmDial } from '../../core/channels.js';

const STATUS_LABEL = {
  stopped: 'STANDBY',
  loading: 'TUNING',
  buffering: 'TUNING',
  retrying: 'RECONNECT',
  playing: 'ON AIR',
  blocked: 'TAP TO PLAY',
};

export default function ClassicRadio({ radio, planner, channelDrag, settings }) {
  const { channels, channel, channelId, status, on, volume, setVolume, toggle, pick, select } = radio;
  // 다이얼은 서울 FM 채널만, 주파수 순서로 칸이 나뉜다. 인터넷·AM·지역 채널은 프리셋 버튼으로 고른다
  const stations = useMemo(() => channels.filter(onFmDial).sort((a, b) => Number(a.freq) - Number(b.freq)), [channels]);
  const [bank, setBank] = useBank(channel);
  const index = stations.findIndex((s) => s.id === channelId);
  const [preview, setPreview] = useState(null);
  const shown = preview !== null ? stations[preview] : channel;
  const [setup, setSetup] = useState(false); // SET: 프리셋 자리에 디자인 고르기
  const toggleSetup = () => {
    tick(0.05);
    setSetup((v) => !v);
  };
  useEffect(() => {
    if (!setup) return;
    const onKey = (e) => e.key === 'Escape' && setSetup(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setup]);

  return (
    <main className="radio">
      <section className="speaker" aria-hidden="true">
        <span className="speaker-cone" />
        <span className="speaker-logo">NDO Radio</span>
      </section>

      <section className={`faceplate ${on ? 'is-on' : ''}`}>
        <div className="fp-top">
          <span className="fp-status">
            <span className={`lamp is-${status}`} aria-hidden="true" />
            <span className="fp-label" role="status">
              {STATUS_LABEL[status]}
            </span>
          </span>
        </div>

        <TuningDial
          stations={stations}
          index={index}
          preview={preview}
          onPreview={setPreview}
          onCommit={(i) => select(stations[i].id)}
        />

        <div className="nameplate">
          <span className="np-brand">{shown.brand}</span>
          <span className="np-name">{shown.name}</span>
          <span className="np-freq">{freqLabel(shown)}</span>
        </div>

        <div className="fp-controls">
          <div className="ctl">
            <Knob value={volume} onChange={setVolume} numbers={false} steppers />
            <span className="fp-label">VOL</span>
          </div>
          <div className="ctl">
            <button className={`setkey ${setup ? 'is-down' : ''}`} onClick={toggleSetup} aria-pressed={setup} aria-label="설정" title="설정(디자인 고르기)" />
            <span className="fp-label">SET</span>
          </div>
          <div className="ctl">
            <PowerKnob on={on} onToggle={toggle} />
            <span className="fp-label ctl-onoff">
              <b className={on ? '' : 'is-here'}>OFF</b>
              <b className={on ? 'is-here' : ''}>ON</b>
            </span>
          </div>
        </div>
      </section>

      {setup ? (
        <section className="setup" aria-label="설정">
          <div className="setup-head">
            <span>디자인</span>
            <button className="setup-done" onClick={toggleSetup}>
              닫기
            </button>
          </div>
          <ThemePicker themes={settings.themes} themeId={settings.themeId} onTheme={settings.onTheme} className="setup-themes" />
        </section>
      ) : (
        <>
          <BankTabs bank={bank} onChange={setBank} currentBank={channel.bank} />

          <section className="presets" aria-label="채널">
            {bankSlots(bank).map((c, i) =>
              c ? (
                <button
                  key={c.id}
                  className={`preset ${c.id === channelId ? 'is-current' : ''} ${c.id === channelId && on ? 'is-down' : ''}`}
                  onClick={() => pick(c.id)}
                  onPointerDown={(e) => channelDrag(e, c)}
                  aria-pressed={c.id === channelId && on}
                >
                  <span className="preset-brand">{c.brand}</span>
                  <span className="preset-name">{c.name}</span>
                </button>
              ) : (
                <span key={i} className="preset is-empty" />
              ),
            )}
          </section>
        </>
      )}

      <PlannerButton open={planner.open} onClick={planner.toggle} />
    </main>
  );
}
