// 딸깍 소리: 예약표에서 블록이 10분 칸을 넘어갈 때마다 손끝에 걸리는 느낌을 준다.
// Web Audio로 아주 짧은 클릭음을 만든다(파일 없음). 사용자 조작 중에만 불리므로 자동 재생 제한에 걸리지 않는다.
let ctx = null;

export function tick(volume = 0.05) {
  try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(2200, t);
    osc.frequency.exponentialRampToValueAtTime(900, t + 0.02);
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.025);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.03);
  } catch {
    // 소리를 못 내는 환경이면 조용히 넘어간다
  }
}

// 둔탁한 소리: 다이얼이 끝 멈춤쇠에 닿았을 때("더 안 돌아감"). 낮고 짧은 쿵
export function thud(volume = 0.12) {
  try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(180, t);
    osc.frequency.exponentialRampToValueAtTime(70, t + 0.06);
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.09);
  } catch {
    // 소리를 못 내는 환경이면 조용히 넘어간다
  }
}

// 종이 바스락: 시간표 종이가 펴지고 접힐 때. 잘게 끊기는 잡음(구겨진 종이의 잔 꺾임)을 높은 대역만 남겨 짧게
export function rustle(volume = 0.05) {
  try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    const t = ctx.currentTime;
    const dur = 0.32;
    const n = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, n, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let crackle = 0;
    for (let i = 0; i < n; i++) {
      if (Math.random() < 0.004) crackle = 0.6 + Math.random() * 0.4; // 잔 꺾임
      crackle *= 0.985;
      const env = Math.sin((Math.PI * i) / n); // 가운데가 가장 크게
      data[i] = (Math.random() * 2 - 1) * (0.25 + crackle) * env;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 3200;
    band.Q.value = 0.7;
    const gain = ctx.createGain();
    gain.gain.value = volume;
    src.connect(band).connect(gain).connect(ctx.destination);
    src.start(t);
  } catch {
    // 소리를 못 내는 환경이면 조용히 넘어간다
  }
}

// 무거운 다이얼이 멈춤쇠를 넘을 때: 딸깍보다 낮고 둔한 '턱'
export function clunk(volume = 0.07) {
  try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const low = ctx.createBiquadFilter();
    osc.type = 'square';
    osc.frequency.setValueAtTime(700, t);
    osc.frequency.exponentialRampToValueAtTime(180, t + 0.04);
    low.type = 'lowpass';
    low.frequency.value = 1400;
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    osc.connect(low).connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.06);
  } catch {
    // 소리를 못 내는 환경이면 조용히 넘어간다
  }
}

// 펜으로 종이에 쓰는 소리: 채널을 시간표에 놓아 예약을 적어 넣을 때. "휘익, 휘익" 두 획.
// 펜촉이 종이를 쓸고 지나가는 부드러운 잡음을, 획을 긋는 동안 대역이 미끄러지게(첫 획은 올라가고 둘째 획은 내려감) 만든다
export function scribble(volume = 0.13) {
  try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    const t = ctx.currentTime;
    const rate = ctx.sampleRate;
    const strokes = [
      { at: 0, dur: 0.13, from: 1900, to: 4200 },
      { at: 0.16, dur: 0.11, from: 3800, to: 2100 },
    ];
    for (const st of strokes) {
      const dur = st.dur * (0.9 + Math.random() * 0.2);
      const n = Math.floor(rate * dur);
      const buf = ctx.createBuffer(1, n, rate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < n; i++) {
        const x = i / n;
        const env = Math.sin(Math.PI * x ** 0.7); // 스윽 커졌다가 펜을 떼며 잦아든다
        data[i] = (Math.random() * 2 - 1) * env * (0.85 + 0.15 * Math.sin(i / 9)); // 종이 결의 아주 잔 떨림
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const band = ctx.createBiquadFilter();
      band.type = 'bandpass';
      band.Q.value = 1.6;
      band.frequency.setValueAtTime(st.from, t + st.at);
      band.frequency.exponentialRampToValueAtTime(st.to, t + st.at + dur);
      const gain = ctx.createGain();
      gain.gain.value = volume;
      src.connect(band).connect(gain).connect(ctx.destination);
      src.start(t + st.at);
    }
  } catch {
    // 소리를 못 내는 환경이면 조용히 넘어간다
  }
}

// 종이 구기는 소리: 예약을 시간표 밖으로 끌어내 버릴 때.
// 잘게 연달아 터지는 꺾임(크래클)이 처음에 몰렸다가 잦아든다. 바스락(rustle)보다 거칠고 낮게
export function crumple(volume = 0.12) {
  try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    const t = ctx.currentTime;
    const rate = ctx.sampleRate;
    const dur = 0.34;
    const n = Math.floor(rate * dur);
    const buf = ctx.createBuffer(1, n, rate);
    const data = buf.getChannelData(0);
    let pop = 0;
    for (let i = 0; i < n; i++) {
      const x = i / n;
      const density = 0.012 * (1 - x) ** 1.5 + 0.001; // 꺾임은 앞쪽에 몰린다
      if (Math.random() < density) pop = 0.5 + Math.random() * 0.5;
      pop *= 0.94;
      const bed = 0.12 * (1 - x); // 종이끼리 스치는 바닥 잡음
      data[i] = (Math.random() * 2 - 1) * (bed + pop) * Math.min(1, x * 40);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 2400;
    band.Q.value = 0.6;
    const gain = ctx.createGain();
    gain.gain.value = volume;
    src.connect(band).connect(gain).connect(ctx.destination);
    src.start(t);
  } catch {
    // 소리를 못 내는 환경이면 조용히 넘어간다
  }
}
