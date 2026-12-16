// 큰 주파수 다이얼: 검은 눈금 링(88–108MHz) 가운데에 금색 노브. 잡고 돌리면 방송국마다 딸깍 걸린다.
// 링의 작은 점은 방송국 위치. 지금 고른 방송국 점은 빨갛게.
// 오른쪽 세로 막대(튜닝 표시관): 88(아래)–108(위) 중 지금 위치만큼 빛이 차오른다.
//  - 다이얼을 돌리는 동안에는 칸에 붙기 전의 연속 위치를 따라가서, 어디를 잡고 돌려도 얼마나 왔는지 보인다
//  - 막대를 직접 위아래로 끌어도 채널을 고를 수 있다(잡은 위치와 상관없이 늘 같은 감도)
//  - 지금 채널이 다이얼에 없으면(AM·인터넷·지역) 막대는 비어 있다
import { useRef, useState } from 'react';
import StepKnob from '../../ui/parts/StepKnob.jsx';
import { tick } from '../../ui/parts/tick.js';

const LO = 88;
const HI = 108;
const SWEEP = 270;
export const freqAngle = (f) => -SWEEP / 2 + ((f - LO) / (HI - LO)) * SWEEP;
const angleFreq = (deg) => Math.min(HI, Math.max(LO, LO + ((deg + SWEEP / 2) / SWEEP) * (HI - LO)));
const pct = (f) => ((f - LO) / (HI - LO)) * 100;
const NUMS = [88, 92, 96, 100, 104, 108];
const TICKS = Array.from({ length: HI - LO + 1 }, (_, i) => LO + i);

export default function TuningDial({ stations, index, preview, onPreview, onCommit, onPress }) {
  const R = 100; // 링 바깥 반지름 (viewBox 220 기준, 중심 110)
  const shown = preview ?? index;
  const [live, setLive] = useState(null); // 끄는 중인 연속 주파수(다이얼·막대 공통)
  const freq = live ?? (stations[shown] ? Number(stations[shown].freq) : null);

  return (
    <div className="tuner">
      <svg className="tuner-ring" viewBox="0 0 220 220" aria-hidden="true">
        <circle cx="110" cy="110" r={R} className="ring-band" />
        {TICKS.map((f) => {
          const a = freqAngle(f);
          const long = f % 2 === 0;
          return <line key={f} x1="110" y1={110 - 80} x2="110" y2={110 - (long ? 86 : 83.5)} transform={`rotate(${a} 110 110)`} className="ring-tick" />;
        })}
        {NUMS.map((f) => (
          <text key={f} x="110" y={110 - 89} transform={`rotate(${freqAngle(f)} 110 110)`} textAnchor="middle" className="ring-num">
            {f}
          </text>
        ))}
        {stations.map((s, i) => (
          <circle key={s.id} cx="110" cy={110 - 77} r={i === shown ? 2.4 : 1.6} transform={`rotate(${freqAngle(Number(s.freq))} 110 110)`} className={i === shown ? 'ring-dot is-on' : 'ring-dot'} />
        ))}
      </svg>
      <StepKnob
        className="tuner-knob"
        mode="circular"
        label="주파수 다이얼"
        count={stations.length}
        index={index}
        outerPreview={preview}
        angleFor={(i) => (stations[i] ? freqAngle(Number(stations[i].freq)) : -SWEEP / 2 - 12)}
        onAngle={(deg) => setLive(deg === null ? null : angleFreq(deg))}
        onPreview={onPreview}
        onCommit={onCommit}
        onPress={onPress}
      />
      <TuneBar stations={stations} index={index} shown={shown} freq={freq} live={live} setLive={setLive} onPreview={onPreview} onCommit={onCommit} />
    </div>
  );
}

function TuneBar({ stations, index, shown, freq, live, setLive, onPreview, onCommit }) {
  const tube = useRef(null);
  const drag = useRef(null);

  const nearest = (f) => {
    let best = 0;
    stations.forEach((s, i) => {
      if (Math.abs(Number(s.freq) - f) < Math.abs(Number(stations[best].freq) - f)) best = i;
    });
    return best;
  };
  const follow = (e) => {
    const r = tube.current.getBoundingClientRect();
    const f = Math.min(HI, Math.max(LO, LO + (1 - (e.clientY - r.top) / r.height) * (HI - LO)));
    setLive(f);
    const i = nearest(f);
    if (i !== drag.current.at) {
      tick(0.04);
      drag.current.at = i;
      onPreview(i);
    }
  };

  return (
    <div
      className={`tbar ${live !== null ? 'is-live' : ''} ${freq === null ? 'is-off' : ''}`}
      aria-hidden="true"
      title="위아래로 끌어서 주파수 맞추기"
      onPointerDown={(e) => {
        if (e.button !== 0 || !stations.length) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { at: shown };
        follow(e);
      }}
      onPointerMove={(e) => drag.current && follow(e)}
      onPointerUp={() => {
        const d = drag.current;
        drag.current = null;
        if (!d) return;
        setLive(null);
        onPreview(null);
        if (d.at !== index && d.at >= 0) onCommit(d.at);
      }}
      onPointerCancel={() => {
        drag.current = null;
        setLive(null);
        onPreview(null);
      }}
    >
      <span className="tbar-end">108</span>
      <div className="tbar-tube" ref={tube}>
        <i className="tbar-fill" style={{ height: `${freq === null ? 0 : pct(freq)}%` }} />
        {stations.map((s, i) => (
          <i key={s.id} className={`tbar-mark ${i === shown ? 'is-on' : ''}`} style={{ bottom: `${pct(Number(s.freq))}%` }} />
        ))}
      </div>
      <span className="tbar-end">88</span>
    </div>
  );
}
