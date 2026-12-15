// 클래식 테마(기본): 나무 상자 탁상 라디오. 호두나무 몸체, 금색 타공 스피커 그릴,
// 헤어라인 금색 패널에 큰 주파수 다이얼, 작은 VOL · ON/OFF 노브, 표시등(STANDBY), 프리셋 키.
import { useMemo, useState } from 'react';
import PlannerButton from '../../ui/PlannerButton.jsx';
import SettingsButton from '../../ui/SettingsButton.jsx';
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

export default function ClassicRadio({ radio, planner, channelDrag, onOpenSettings }) {
  const { channels, channel, channelId, status, on, volume, setVolume, toggle, pick, select } = radio;
  // 다이얼은 서울 FM 채널만, 주파수 순서로 칸이 나뉜다. 인터넷·AM·지역 채널은 프리셋 버튼으로 고른다
  const stations = useMemo(() => channels.filter(onFmDial).sort((a, b) => Number(a.freq) - Number(b.freq)), [channels]);
  const [bank, setBank] = useBank(channel);
  const index = stations.findIndex((s) => s.id === channelId);
  const [preview, setPreview] = useState(null);
  const shown = preview !== null ? stations[preview] : channel;

  return (
    <main className="radio">
      <section className="speaker" aria-hidden="true">
        <span className="speaker-cone" />
      </section>

      <section className={`faceplate ${on ? 'is-on' : ''}`}>
        <div className="fp-top">
          <span className="fp-status">
            <span className={`lamp is-${status}`} aria-hidden="true" />
            <span className="fp-label" role="status">
              {STATUS_LABEL[status]}
            </span>
          </span>
          <span className="fp-logo">NDO Radio</span>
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
            <PowerKnob on={on} onToggle={toggle} />
            <span className="fp-label ctl-onoff">
              <b className={on ? '' : 'is-here'}>OFF</b>
              <b className={on ? 'is-here' : ''}>ON</b>
            </span>
          </div>
        </div>
      </section>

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

      <PlannerButton count={radio.schedule.length} open={planner.open} onClick={planner.toggle} />
      <SettingsButton onClick={onOpenSettings} />
    </main>
  );
}
