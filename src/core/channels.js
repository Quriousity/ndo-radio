// 채널 목록. 주파수는 서울·수도권 기준(지역 채널은 비워 둠). freq가 없으면 인터넷 전용.
// 스트림 주소는 방송사가 주기적으로 바꾸므로, 재생할 때마다 resolveStream()으로 새로 받아온다.
// 채널은 묶음(BANKS)으로 나뉘고, 라디오의 프리셋 버튼 9개는 지금 고른 묶음의 채널을 보여 준다.
const fixed = (url, extra = {}) => ({ kind: 'fixed', url, ...extra });

export const BANKS = [
  { id: 'main', name: '지상파' },
  { id: 'more', name: '방송사' },
  { id: 'faith', name: '종교·음악' },
  { id: 'metro', name: '수도권' },
  { id: 'busan', name: '부산' },
  { id: 'daegu', name: '대구' },
];
export const BANK_SIZE = 9;

const LIST = {
  main: [
    { id: 'kbs-1fm', brand: 'KBS', name: '클래식FM', freq: '93.1', src: { kind: 'kbs', code: 24 } },
    { id: 'kbs-2fm', brand: 'KBS', name: '쿨FM', freq: '89.1', src: { kind: 'kbs', code: 25 } },
    { id: 'kbs-1radio', brand: 'KBS', name: '1라디오', freq: '97.3', src: { kind: 'kbs', code: 21 } },
    { id: 'kbs-happy', brand: 'KBS', name: '해피FM', freq: '106.1', src: { kind: 'kbs', code: 22 } },
    { id: 'mbc-fm4u', brand: 'MBC', name: 'FM4U', freq: '91.9', src: { kind: 'mbc', ch: 'mfm' } },
    { id: 'mbc-sfm', brand: 'MBC', name: '표준FM', freq: '95.9', src: { kind: 'mbc', ch: 'sfm' } },
    { id: 'sbs-power', brand: 'SBS', name: '파워FM', freq: '107.7', src: { kind: 'sbs', path: 'powerpc/powerfm' } },
    { id: 'sbs-love', brand: 'SBS', name: '러브FM', freq: '103.5', src: { kind: 'sbs', path: 'lovepc/lovefm' } },
    { id: 'ebs-fm', brand: 'EBS', name: 'EBS FM', freq: '104.5', src: fixed('https://ebsonair.ebs.co.kr/fmradiofamilypc/familypc1m/playlist.m3u8') },
  ],
  more: [
    { id: 'kbs-3radio', brand: 'KBS', name: '3라디오', freq: '104.9', src: { kind: 'kbs', code: 23 } },
    { id: 'kbs-hanminjok', brand: 'KBS', name: '한민족방송', am: '972', src: { kind: 'kbs', code: 26 } },
    { id: 'kbs-world', brand: 'KBS', name: '월드라디오', src: { kind: 'kbsworld' } },
    { id: 'mbc-allthat', brand: 'MBC', name: '올댓뮤직', src: { kind: 'mbc', ch: 'chm' } },
    { id: 'sbs-gorealla', brand: 'SBS', name: '고릴라M', src: { kind: 'sbs', path: 'sbsdmbpc/sbsdmb' } },
    { id: 'ebs-bandi', brand: 'EBS', name: '반디', src: fixed('https://ebsonair.ebs.co.kr/cloud1/iradio/playlist.m3u8') },
    { id: 'ytn', brand: 'YTN', name: 'YTN 라디오', freq: '94.5', src: fixed('https://radiolive.ytn.co.kr/radio/_definst_/20211118_fmlive/playlist.m3u8') },
    // TBS는 오디오 전용 스트림이 없어 보이는 라디오(영상) 주소를 쓴다. 소리만 나오지만 데이터는 영상만큼 쓴다
    { id: 'tbs-fm', brand: 'TBS', name: 'TBS FM', freq: '95.1', src: fixed('https://cdnfm.tbs.seoul.kr/tbs/_definst_/tbs_fm_web_360.smil/playlist.m3u8') },
    { id: 'tbs-efm', brand: 'TBS', name: 'eFM', freq: '101.3', src: fixed('https://cdnefm.tbs.seoul.kr/tbs/_definst_/tbs_efm_web_360.smil/playlist.m3u8') },
  ],
  faith: [
    { id: 'cbs-music', brand: 'CBS', name: '음악FM', freq: '93.9', src: fixed('https://m-aac.cbs.co.kr/mweb_cbs939/_definst_/cbs939.stream/playlist.m3u8') },
    { id: 'cbs-std', brand: 'CBS', name: '표준FM', freq: '98.1', src: fixed('https://m-aac.cbs.co.kr/mweb_cbs981/_definst_/cbs981.stream/playlist.m3u8') },
    { id: 'cbs-joy4u', brand: 'CBS', name: 'JOY4U', src: fixed('https://m-aac.cbs.co.kr/mweb_cbscmc/_definst_/cbscmc.stream/playlist.m3u8') },
    { id: 'bbs', brand: 'BBS', name: '불교방송', freq: '101.9', src: fixed('https://bbslive.clouducs.com/bbsradio-mlive/radio.stream/playlist.m3u8') },
    { id: 'cpbc', brand: 'CPBC', name: '평화방송', freq: '105.3', src: { kind: 'cpbc' } },
    { id: 'febc', brand: 'FEBC', name: '극동방송', freq: '106.9', src: fixed('https://mlive2.febc.net/live/seoulfm/playlist.m3u8') },
    { id: 'wbs', brand: 'WBS', name: '원음방송', freq: '89.7', src: fixed('https://wbsradio.kr/wbs-seoul', { direct: true }) },
    { id: 'gugak', brand: '국악', name: '국악방송', freq: '99.1', src: fixed('https://mgugaklive.nowcdn.co.kr/gugakradio/gugakradio.stream/playlist.m3u8') },
  ],
  metro: [
    { id: 'kfn', brand: '국방', name: '국방FM', freq: '96.7', src: fixed('https://mediaworks.dema.mil.kr/live_edge/audio.sdp/playlist.m3u8') },
    { id: 'tbn-gyeongin', brand: 'TBN', name: '경인교통방송', freq: '100.5', src: fixed('https://www.tbn.it.kr/gyeongin/myStream/playlist.m3u8') },
    { id: 'ifm', brand: 'iFM', name: '경인방송', freq: '90.7', src: fixed('https://stream.ifm.kr/live/aod1/playlist.m3u8') },
    { id: 'obs', brand: 'OBS', name: 'OBS 라디오', src: fixed('https://vod3.obs.co.kr:444/live/obsstream1/radio.stream/playlist.m3u8') },
    { id: 'arirang', brand: '아리랑', name: '아리랑 라디오', freq: '88.7', src: fixed('https://amdlive-ch03-ctnd-com.akamaized.net/arirang_3ch/arirang_3ch_audio/playlist.m3u8') },
  ],
  busan: [
    { id: 'busan-kbs1', brand: 'KBS', name: '부산 1라디오', region: '부산', src: { kind: 'kbs', code: '10_21' } },
    { id: 'busan-kbsfm', brand: 'KBS', name: '부산 1FM', region: '부산', src: { kind: 'kbs', code: '10_24' } },
    { id: 'busan-mbc-sfm', brand: 'MBC', name: '부산 표준FM', region: '부산', src: { kind: 'busanmbc', band: 'AM' } },
    { id: 'busan-mbc-fm4u', brand: 'MBC', name: '부산 FM4U', region: '부산', src: { kind: 'busanmbc', band: 'FM' } },
    { id: 'busan-cbs', brand: 'CBS', name: '부산 표준FM', region: '부산', src: fixed('https://m-aac.cbs.co.kr/busan939/_definst_/busan939.stream/playlist.m3u8') },
    { id: 'busan-befm', brand: 'BeFM', name: '부산영어방송', region: '부산', src: fixed('https://live.cdn.smilecdn.com/befm905_live/live/playlist.m3u8') },
  ],
  daegu: [
    { id: 'daegu-kbs1', brand: 'KBS', name: '대구 1라디오', region: '대구', src: { kind: 'kbs', code: '30_21' } },
    { id: 'daegu-kbsfm', brand: 'KBS', name: '대구 1FM', region: '대구', src: { kind: 'kbs', code: '30_24' } },
    { id: 'daegu-mbc-sfm', brand: 'MBC', name: '대구 표준FM', region: '대구', src: fixed('https://5ee1ec6f32118.streamlock.net/amradio/am/playlist.m3u8') },
    { id: 'daegu-mbc-fm4u', brand: 'MBC', name: '대구 FM4U', region: '대구', src: fixed('https://5ee1ec6f32118.streamlock.net/fmradio/fm/playlist.m3u8') },
  ],
};

export const CHANNELS = BANKS.flatMap((b, bank) => LIST[b.id].map((c) => ({ ...c, bank })));

export const channelById = (id) => CHANNELS.find((c) => c.id === id) ?? CHANNELS[0];

// 묶음 하나의 프리셋 자리 9칸(빈자리는 null)
export const bankSlots = (bank) => {
  const list = CHANNELS.filter((c) => c.bank === bank);
  return Array.from({ length: BANK_SIZE }, (_, i) => list[i] ?? null);
};

// 서울 FM 다이얼(88–108MHz)에 올릴 수 있는 채널
export const onFmDial = (c) => Boolean(c.freq) && !c.region;

// 화면에 쓰는 주파수 글자: '93.1 MHz' · 'AM 972 kHz' · '부산' · '인터넷'
export const freqLabel = (c) => (c.freq ? `${c.freq} MHz` : c.am ? `AM ${c.am} kHz` : c.region ?? '인터넷');

const inTauri = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;

// 데스크톱 앱에서는 Tauri HTTP 플러그인(CORS 제한 없음), 브라우저에서는 일반 fetch.
async function getText(url, browserUrl = url) {
  let res;
  if (inTauri) {
    const { fetch: tauriFetch } = await import('@tauri-apps/plugin-http');
    res = await tauriFetch(url);
  } else {
    res = await fetch(browserUrl, { cache: 'no-store' });
  }
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.text()).trim();
}

function mustBeUrl(text) {
  if (!/^https?:\/\//.test(text)) throw new Error('스트림 주소를 받지 못했습니다');
  return text;
}

export async function resolveStream(channel) {
  const s = channel.src;
  switch (s.kind) {
    case 'kbs': {
      const json = JSON.parse(await getText(`https://cfpwwwapi.kbs.co.kr/api/v1/landing/live/channel_code/${s.code}`));
      const items = json?.channel_item ?? [];
      // 보이는 라디오(bora, 영상)가 섞여 올 수 있어 오디오 항목을 먼저 고른다
      const item = items.find((i) => i.media_type === 'radio' || i.media_type === 'local') ?? items[0];
      return mustBeUrl(item?.service_url ?? '');
    }
    case 'kbsworld': {
      // 공식 플레이어용 HTML 조각에서 주소를 꺼낸다(CORS가 없어 브라우저에서는 개발 서버 프록시를 거침)
      const q = '/service/inc/aod.htm?lang=k&vod_division=live&ch=&playing=';
      const html = await getText(`https://world.kbs.co.kr${q}`, `/proxy/kbsworld${q}`);
      const m = html.match(/src="(https:\/\/[^"]+\.m3u8[^"]*)"/);
      return mustBeUrl(m ? m[1].replace(/&amp;/g, '&') : '');
    }
    case 'cpbc': {
      const json = JSON.parse(await getText('https://apis.cpbc.co.kr/play-api/2.0/onair/channel/radio?jwt-token=&ssl=Y'));
      return mustBeUrl(json?.onair?.source?.mediasource?.mediaurl ?? '');
    }
    case 'busanmbc':
      return `https://brook.bsmbc.com/live/BusanMBC_${s.band}_onairstream.${busanMbcCode()}/playlist.m3u8`;
    case 'mbc': {
      const q = `/aacplay.ashx?agent=webapp&channel=${s.ch}`;
      return mustBeUrl(await getText(`https://sminiplay.imbc.com${q}`, `/proxy/mbc${q}`));
    }
    case 'sbs':
      return mustBeUrl(await getText(`https://apis.sbs.co.kr/play-api/1.0/livestream/${s.path}?protocol=hls&ssl=Y`));
    case 'fixed':
      return s.url;
    default:
      throw new Error('알 수 없는 채널');
  }
}

// 부산MBC 주소에 들어가는 날짜 코드: 한국 시각 yymmdd의 숫자를 글자로 바꾼 것(매일 바뀜)
function busanMbcCode(date = new Date()) {
  const ymd = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', year: '2-digit', month: '2-digit', day: '2-digit' })
    .format(date)
    .replace(/\D/g, '');
  return [...ymd].map((d) => 'qhsagbjcpd'[d]).join('');
}
