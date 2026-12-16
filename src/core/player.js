import Hls from 'hls.js/light'; // 자막·DRM 기능이 빠진 가벼운 버전
import { resolveStream } from './channels.js';

// 상태: stopped | loading | playing | buffering | retrying | blocked
// - 끊기면 스트림 주소를 새로 받아와 다시 연결한다(3초, 6초, 12초 … 최대 30초 간격).
// - blocked: 브라우저가 자동 재생을 막은 상태. 화면을 한 번 누르면 이어서 재생한다.
// 소리는 언제나 한 곳에서만: 재생기가 둘 이상 생겨도(개발 중 코드 고침 · StrictMode) 하나가 켜지면 나머지는 조용히 멈춘다
const players = new Set();

export class RadioPlayer {
  constructor(onStatus) {
    players.add(this);
    this.onStatus = onStatus;
    this.audio = new Audio();
    this.audio.preload = 'none';
    this.hls = null;
    this.channel = null;
    this.session = 0; // play/stop 할 때마다 증가. 이전 세션의 늦은 콜백을 무시하는 용도
    this.retries = 0;
    this.retryTimer = null;
    this.stallTimer = null;

    const a = this.audio;
    a.addEventListener('playing', () => {
      this.retries = 0;
      this.clearStall();
      this.set('playing');
    });
    a.addEventListener('waiting', () => {
      if (!this.channel) return;
      this.set('buffering');
      // 20초 넘게 멈춰 있으면 새로 연결
      this.clearStall();
      const s = this.session;
      this.stallTimer = setTimeout(() => this.fail(s, 'stall'), 20000);
    });
    a.addEventListener('error', () => this.channel && !this.hls && this.fail(this.session, 'media'));
    a.addEventListener('ended', () => this.channel && this.fail(this.session, 'ended'));
  }

  set(status) {
    this.status = status;
    this.onStatus(status);
  }

  setVolume(v) {
    this.audio.volume = Math.min(1, Math.max(0, v));
  }

  // 사용자가 직접(또는 예약이) 새로 켤 때
  start(channel) {
    this.retries = 0;
    return this.play(channel);
  }

  async play(channel) {
    for (const p of players) if (p !== this) p.halt();
    const s = ++this.session;
    this.channel = channel;
    clearTimeout(this.retryTimer);
    this.teardown();
    this.set(this.retries ? 'retrying' : 'loading');
    try {
      const url = await resolveStream(channel);
      if (s !== this.session) return;
      if (channel.src.direct) {
        // 일반 오디오 스트림(MP3 등)은 hls.js 없이 바로 재생
        this.audio.src = url;
      } else if (Hls.isSupported()) {
        const hls = new Hls({ enableWorker: true, lowLatencyMode: false });
        this.hls = hls;
        hls.on(Hls.Events.ERROR, (_e, data) => {
          if (data.fatal) this.fail(s, data.type);
        });
        hls.loadSource(url);
        hls.attachMedia(this.audio);
      } else if (this.audio.canPlayType('application/vnd.apple.mpegurl')) {
        this.audio.src = url;
      } else {
        throw new Error('이 환경에서는 스트림을 재생할 수 없습니다');
      }
      await this.audio.play();
    } catch (err) {
      if (s !== this.session) return;
      if (err?.name === 'NotAllowedError') {
        this.set('blocked');
        return;
      }
      if (err?.name === 'AbortError') return; // 다른 채널로 바뀌면서 중단된 경우
      console.warn('[radio] 재생 실패:', err);
      this.fail(s, 'resolve');
    }
  }

  // 자동 재생이 막혔을 때 사용자 클릭으로 이어 재생
  resume() {
    if (this.channel) this.play(this.channel);
  }

  fail(session, reason) {
    if (session !== this.session || !this.channel || this.failedSession === session) return;
    this.failedSession = session;
    console.warn('[radio] 끊김:', reason);
    this.teardown();
    this.set('retrying');
    const delay = Math.min(30, 3 * 2 ** this.retries) * 1000;
    this.retries += 1;
    const ch = this.channel;
    this.retryTimer = setTimeout(() => {
      if (session === this.session) this.play(ch);
    }, delay);
  }

  stop() {
    this.halt();
    this.set('stopped');
  }

  // 상태 알림 없이 소리만 끊는다(다른 재생기가 켜질 때)
  halt() {
    this.session += 1;
    this.channel = null;
    this.retries = 0;
    clearTimeout(this.retryTimer);
    this.teardown();
  }

  clearStall() {
    clearTimeout(this.stallTimer);
    this.stallTimer = null;
  }

  teardown() {
    this.clearStall();
    if (this.hls) {
      this.hls.destroy();
      this.hls = null;
    }
    this.audio.pause();
    this.audio.removeAttribute('src');
    this.audio.load();
  }
}

// 개발 중 이 파일이 바뀌어 새로 불러올 때, 예전 재생기의 소리가 남아 계속 나오지 않게 모두 끊는다
if (import.meta.hot) import.meta.hot.dispose(() => players.forEach((p) => p.halt()));
