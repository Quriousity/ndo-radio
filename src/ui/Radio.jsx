// 라디오 몸체(모든 테마 공통). 클래식에서 다듬은 구조 그대로, 재질만 테마가 바꾼다(themes/radio.css + 각 테마 CSS).
// 스피커 그릴(가운데 로고: theme.logo), 패널: 윗줄 왼쪽 표시등(STANDBY) · 가운데 주파수 표시창, 큰 주파수 다이얼,
// 다이얼 아래 양쪽 모서리에 전원 · 음량 노브. 방송국 이름판은 없다: 지금 · 고르는 중인 방송국은 오른쪽 목록의 판이 가리킨다.
// 몸체 맨 아래 건반 줄(SET 설정 · SCHEDULE 예약표 · LIST 채널 목록).
// SET 판은 건반 줄 뒤에서 아래로, 채널 목록(주파수 순)은 몸체 오른쪽에 이어 붙어 옆으로 밀려 나온다.
import { useEffect, useMemo, useState } from 'react';
import { onFmDial } from '../core/channels.js';
import ChannelList from './ChannelList.jsx';
import PlannerButton from './PlannerButton.jsx';
import ThemePicker from './ThemePicker.jsx';
import TuningDial from './TuningDial.jsx';
import Knob from './parts/Knob.jsx';
import PowerKnob from './parts/PowerKnob.jsx';
import { tick } from './parts/tick.js';

const STATUS_LABEL = {
  stopped: 'STANDBY',
  loading: 'TUNING',
  buffering: 'TUNING',
  retrying: 'RECONNECT',
  playing: 'ON AIR',
  blocked: 'PAUSED', // 브라우저가 자동 재생을 막음(아무 데나 누르면 이어 재생)
};
const LABELS = [...new Set(Object.values(STATUS_LABEL))];

const SETUP_MS = 340; // 디자인 판이 접히는 시간
const LIST_MS = 340; // 채널 목록이 접히는 시간(classic.css · ui.css의 list-close와 같게)

export default function Radio({ theme, radio, planner, side, channelDrag, settings }) {
  // 채널 고르기(다이얼 · 목록)는 select: 꺼져 있으면 주파수만 맞추고 소리는 내지 않는다(켜는 건 ON/OFF 노브와 예약만)
  const { channels, channelId, status, on, volume, setVolume, toggle, select } = radio;
  const channelEdit = { save: radio.saveChannel, remove: radio.removeChannel, reset: radio.resetChannels, edited: radio.channelsEdited };
  // 다이얼은 서울 FM 채널만, 주파수 순서로 칸이 나뉜다. 인터넷·AM·지역 채널은 오른쪽 목록에서 고른다
  const stations = useMemo(() => channels.filter(onFmDial).sort((a, b) => Number(a.freq) - Number(b.freq)), [channels]);
  const index = stations.findIndex((s) => s.id === channelId);
  const [preview, setPreview] = useState(null);
  // 윗줄 가운데 표시창: 다이얼을 돌리는 동안엔 고르는 중인 방송국, 아니면 지금 채널(다이얼에 없으면 AM 972 · WEB · 부산)
  const current = channels.find((c) => c.id === channelId);
  const shownFreq = preview !== null ? stations[preview]?.freq : current?.freq;
  const readout = shownFreq ?? (!current ? '—' : current.am ? `AM ${current.am}` : current.region ?? 'WEB');
  const [setup, setSetup] = useState(false); // SET: 건반 줄 아래에 디자인 고르기 판
  // 판을 접을 때는 접히는 동안 그려 두었다가 치운다
  const [setupShown, setSetupShown] = useState(false);
  useEffect(() => {
    if (setup) return setSetupShown(true);
    const t = setTimeout(() => setSetupShown(false), SETUP_MS);
    return () => clearTimeout(t);
  }, [setup]);
  const toggleSetup = () => {
    tick(0.05);
    setSetup((v) => !v);
  };
  // 채널 목록: 접을 때는 미끄러져 들어가는 동안 그려 두었다가 치운다
  const [listShown, setListShown] = useState(side.open);
  const [listClosing, setListClosing] = useState(false);
  useEffect(() => {
    if (side.open) {
      setListShown(true);
      setListClosing(false);
      return;
    }
    setListClosing(true);
    const t = setTimeout(() => {
      setListShown(false);
      setListClosing(false);
    }, LIST_MS);
    return () => clearTimeout(t);
  }, [side.open]);
  const toggleList = () => {
    tick(0.05);
    side.toggle();
  };
  useEffect(() => {
    if (!setup) return;
    const onKey = (e) => e.key === 'Escape' && setSetup(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setup]);

  return (
    <>
      <main className="radio">
        <section className="speaker" aria-hidden="true">
          <span className="speaker-cone" />
          <span className="speaker-logo">{typeof theme.logo === 'string' ? theme.logo : <theme.logo />}</span>
        </section>

        <section className={`faceplate ${on ? 'is-on' : ''}`}>
          <div className="fp-top">
            <span className="fp-status">
              <span className={`lamp is-${status}`} aria-hidden="true" />
              {/* 상태 글자는 모두 한자리에 겹쳐 두고 지금 것만 스르르 나타난다(글자가 툭 바뀌지 않게) */}
              <span className="fp-label fp-status-text" role="status">
                {LABELS.map((l) => (
                  <span key={l} className={l === STATUS_LABEL[status] ? 'is-here' : ''} aria-hidden={l !== STATUS_LABEL[status]}>
                    {l}
                  </span>
                ))}
              </span>
            </span>
            <span className={`fp-freq ${preview !== null ? 'is-live' : ''} ${on ? 'is-on' : ''}`} aria-label="지금 주파수">
              <b>{readout}</b>
              {shownFreq && <small>MHz</small>}
            </span>
            <span aria-hidden="true" />
          </div>

          {/* 다이얼 줄: 가운데 주파수 다이얼, 아래 양쪽 모서리에 소리 노브(왼쪽 전원 · 오른쪽 음량) */}
          <div className="fp-dialrow">
            <TuningDial
              stations={stations}
              index={index}
              preview={preview}
              onPreview={setPreview}
              onCommit={(i) => select(stations[i].id)}
            />
            <div className="ctl ctl-power">
              <PowerKnob on={on} onToggle={toggle} />
              <span className="fp-label ctl-onoff">
                <b className={on ? '' : 'is-here'}>OFF</b>
                <b className={on ? 'is-here' : ''}>ON</b>
              </span>
            </div>
            <div className="ctl ctl-vol">
              <Knob value={volume} onChange={setVolume} />
              <span className="fp-label">VOL</span>
            </div>
          </div>
        </section>

        {/* 판을 여는 건반 줄: 설정 · 예약표 · 채널 목록(목록이 오른쪽에 붙으니 LIST도 오른쪽). 열려 있는 동안 눌린 채로 걸리고 불이 켜진다 */}
        <div className="keyrow">
          <button className={`wkey ${setup ? 'is-open' : ''}`} onClick={toggleSetup} aria-pressed={setup} aria-label="설정" title="설정(디자인 고르기)">
            <span className="pb-title">Set</span>
          </button>
          <PlannerButton open={planner.open} onClick={planner.toggle} />
          <button className={`wkey ${side.open ? 'is-open' : ''}`} onClick={toggleList} aria-pressed={side.open} aria-label="채널 목록" title={side.open ? '채널 목록 접기' : '채널 목록 펼치기'}>
            <span className="pb-title">List</span>
          </button>
        </div>
        {/* SET을 누르면 건반 줄 아래로 디자인 고르기 판이 펼쳐진다 */}
        {setupShown && (
          <div className={`setup-drawer ${setup ? '' : 'is-closing'}`}>
          <section className="setup" aria-label="설정">
            <ThemePicker themes={settings.themes} themeId={settings.themeId} onTheme={settings.onTheme} english className="setup-themes" />
          </section>
          </div>
        )}
      </main>
      {listShown && <ChannelList closing={listClosing} channels={channels} edit={channelEdit} channelId={channelId} previewId={preview !== null ? stations[preview]?.id : null} on={on} pick={select} channelDrag={channelDrag} />}
    </>
  );
}
