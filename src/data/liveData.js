export const CONDITIONS = {
  0: { zh: '晴朗', en: 'Mostly Clear' },
  1: { zh: '大部晴朗', en: 'Mostly Sunny' },
  2: { zh: '多云', en: 'Partly Cloudy' },
  3: { zh: '阴', en: 'Mostly Cloudy' },
  45: { zh: '薄雾', en: 'Misty' },
  48: { zh: '雾凇', en: 'Fog' },
  51: { zh: '毛毛雨', en: 'Light Drizzle' },
  53: { zh: '细雨', en: 'Drizzle' },
  61: { zh: '小雨', en: 'Light Rain' },
  63: { zh: '中雨', en: 'Rain' },
  65: { zh: '大雨', en: 'Heavy Rain' },
  71: { zh: '小雪', en: 'Light Snow' },
  80: { zh: '阵雨', en: 'Showers' },
  95: { zh: '雷暴', en: 'Thunderstorm' },
};

export const WEEKDAYS_ZH = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
export const WEEKDAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const INITIAL_WEATHER = {
  location: { name: '深圳' },
  current: {
    temperature_2m: 23.4,
    apparent_temperature: 24.6,
    relative_humidity_2m: 68,
    wind_speed_10m: 11.4,
    weather_code: 2,
    is_day: 1,
    time: '2026-12-04T11:00',
  },
  hourly: {
    time: [
      '2026-12-04T11:00', '2026-12-04T12:00', '2026-12-04T14:00', '2026-12-04T16:00',
      '2026-12-04T18:00', '2026-12-04T20:00', '2026-12-04T22:00', '2026-12-05T00:00',
    ],
    temperature_2m: [23.4, 25.6, 27.4, 26.2, 23.8, 22.1, 21.0, 20.2],
    weather_code: [2, 1, 1, 2, 2, 3, 3, 2],
    precipitation_probability: [10, 5, 8, 15, 22, 28, 18, 12],
    is_day: [1, 1, 1, 1, 1, 0, 0, 0],
  },
  daily: {
    time: ['2026-12-04', '2026-12-05', '2026-12-06', '2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10'],
    weather_code: [2, 1, 3, 61, 2, 1, 0],
    temperature_2m_min: [19, 18, 17, 16, 18, 19, 20],
    temperature_2m_max: [28, 27, 24, 22, 25, 27, 28],
    precipitation_probability_max: [15, 10, 35, 78, 20, 10, 5],
    uv_index_max: [6.2, 6.8, 4.1, 2.5, 5.4, 6.5, 7.0],
    sunrise: ['2026-12-04T06:48'],
    sunset: ['2026-12-04T17:39'],
  },
};

export const INITIAL_NEWS = [
  {
    id: 'demo-1',
    sourceName: 'IT之家',
    title: '新一代轻量化波导 AR 眼镜实测：全天候空间光学界面迎来拐点',
    excerpt: '光机重量下探至 38g，无黑底全透光光学卡片与低功耗语音链路成为新一代空间交互基线。',
    media: { images: ['https://images.unsplash.com/photo-1617802690992-15d93263d3a9?auto=format&fit=crop&w=900&q=80'] },
  },
  {
    id: 'demo-2',
    sourceName: 'Hacker News',
    title: 'Additive Light Displays: Why Pure Black Means Transparent on Optical Waveguides',
    score: 342,
    excerpt: 'Designing luminous translucent spatial interfaces that float cleanly over daylight environments.',
  },
  {
    id: 'demo-3',
    sourceName: 'BBC 中文',
    title: '端云协同语音助手接管本地连接器：智能眼镜步入主动服务时代',
    excerpt: '通过低延迟蓝牙与加密链路，随身 AI 可以实时调起天气、新闻、视频与日程。',
  },
  {
    id: 'demo-4',
    sourceName: 'The Verge',
    title: 'Liquid glass, refraction veils, and tactile micro-motion in 2026 spatial UI',
    excerpt: 'How spring-physics micro widgets are replacing static dashboard boxes.',
  },
];

export const INITIAL_VIDEOS = [
  {
    id: 'v1',
    title: 'Spatial Computing & Optical Glass UI — 2026 Design Film',
    author: 'GlassTube Curated',
    sourcePlatform: 'YouTube',
    duration: '04:18',
    media: { images: ['https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=900&q=80'] },
  },
  {
    id: 'v2',
    title: 'AR Smart Glasses Field Test: Daylight Waveguide Clarity',
    author: 'Optical Lab',
    sourcePlatform: 'YouTube',
    duration: '08:42',
    media: { images: ['https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?auto=format&fit=crop&w=900&q=80'] },
  },
  {
    id: 'v3',
    title: 'Teenage Engineering & Nothing Industrial UI Breakdown',
    author: 'Design Craft',
    sourcePlatform: 'Bilibili',
    duration: '06:15',
    media: { images: ['https://images.unsplash.com/photo-1550745165-9bc0b252726f?auto=format&fit=crop&w=900&q=80'] },
  },
];

export const INITIAL_CALENDAR = [
  { id: 'c1', time: '09:30', end: '10:30', title: 'Lego OS 光学 UI 1:1 走查', loc: '南山设计工坊 · 4F', status: 'past' },
  { id: 'c2', time: '11:00', end: '12:00', title: 'Muse 语音全链路联调', loc: '硬件实验室 B2', status: 'current' },
  { id: 'c3', time: '14:30', end: '15:45', title: '空间 Widget 弹簧动效验收', loc: '线上 · 腾讯会议', status: 'upcoming' },
  { id: 'c4', time: '17:00', end: '18:00', title: 'GlassTube 播放链路测试', loc: '媒体组工位', status: 'future' },
];

export const INITIAL_BUDGET = {
  limit: 4800,
  entries: [
    { id: 'b1', title: '东京往返机票', amount: 1860, cat: '交通' },
    { id: 'b2', title: '涩谷设计酒店 2 晚', amount: 1240, cat: '住宿' },
    { id: 'b3', title: '表参道咖啡与晚餐', amount: 340, cat: '餐饮' },
  ],
};

export function toUnit(tempC, unit = 'C') {
  if (tempC == null || !Number.isFinite(Number(tempC))) return 23;
  return unit === 'F' ? Math.round(Number(tempC) * 9 / 5 + 32) : Math.round(Number(tempC));
}

export function deriveWeatherModel(raw, override = 'live', selectedDay = 0) {
  const c = raw?.current || INITIAL_WEATHER.current;
  const d = raw?.daily || INITIAL_WEATHER.daily;
  const h = raw?.hourly || INITIAL_WEATHER.hourly;
  const condMeta = CONDITIONS[c.weather_code] || { zh: '多云', en: 'Partly Cloudy' };

  let mood = 'day';
  let label = 'Day';
  let condZh = condMeta.zh;
  let condEn = condMeta.en;
  let alert = '';
  let sunPos = 0.62;
  let baseTemp = c.temperature_2m ?? 23;

  if (override === 'live') {
    const code = Number(c.weather_code);
    if (code >= 95 || (code >= 63 && code <= 67)) {
      mood = 'storm'; label = 'Storm'; condEn = 'Storm Alert'; alert = '暴雨雷电预警 · 持续至 22:00'; sunPos = 0.72;
    } else if (c.is_day === 0) {
      mood = 'night'; label = 'Night'; condEn = 'Clear Night'; sunPos = 0.34;
    } else {
      const hr = Number((c.time || '12:00').slice(11, 13)) || 12;
      if (hr >= 16 && hr <= 19) { mood = 'evening'; label = 'Evening'; condEn = 'Golden Hour'; sunPos = 0.78; }
      else { mood = 'day'; label = 'Day'; sunPos = 0.58; }
    }
  } else if (override === 'day') {
    mood = 'day'; label = 'Day'; baseTemp = 24; condZh = '晴朗'; condEn = 'Mostly Clear'; sunPos = 0.64;
  } else if (override === 'evening') {
    mood = 'evening'; label = 'Evening'; baseTemp = 17; condZh = '落日微风'; condEn = 'Golden Hour'; sunPos = 0.79;
  } else if (override === 'night') {
    mood = 'night'; label = 'Night'; baseTemp = 12; condZh = '满月晴夜'; condEn = 'Full Moon'; sunPos = 0.30;
  } else if (override === 'storm') {
    mood = 'storm'; label = 'Storm'; baseTemp = 19; condZh = '雷阵雨'; condEn = 'Storm Alert'; alert = '暴雨预警至 22:00'; sunPos = 0.68;
  }

  const dayCount = Math.min(7, d.time?.length || 0);
  const daily = Array.from({ length: dayCount }, (_, i) => {
    const iso = d.time[i];
    const dt = new Date(iso + 'T12:00:00');
    const wkZh = Number.isNaN(dt.getTime()) ? iso.slice(5) : WEEKDAYS_ZH[dt.getDay()];
    const wkEn = Number.isNaN(dt.getTime()) ? iso.slice(5) : WEEKDAYS_EN[dt.getDay()];
    return {
      iso,
      labelZh: i === 0 ? '今天' : i === 1 ? '明天' : wkZh,
      shortZh: `${i === 0 ? '今天' : i === 1 ? '明天' : wkZh} ${iso.slice(8)}`,
      shortEn: `${wkEn} ${iso.slice(8)}`,
      lo: d.temperature_2m_min?.[i] ?? 18,
      hi: d.temperature_2m_max?.[i] ?? 27,
      code: d.weather_code?.[i] ?? 2,
      rain: d.precipitation_probability_max?.[i] ?? 10,
    };
  });

  const safeIdx = Math.min(selectedDay, Math.max(0, daily.length - 1));
  const temp = safeIdx === 0
    ? baseTemp
    : Math.round(((daily[safeIdx]?.hi ?? baseTemp) + (daily[safeIdx]?.lo ?? baseTemp)) / 2);

  const hourly = (h.time || []).slice(0, 8).map((t, i) => ({
    time: t.slice(11, 16),
    temp: h.temperature_2m?.[i] ?? 22,
    code: h.weather_code?.[i] ?? 2,
    rain: h.precipitation_probability?.[i] ?? 10,
  }));

  return {
    city: raw?.location?.name || '深圳',
    region: 'Guangdong · China',
    mood, label, condZh, condEn, alert, sunPos,
    temp,
    hi: daily[safeIdx]?.hi ?? 28,
    lo: daily[safeIdx]?.lo ?? 19,
    feels: c.apparent_temperature ?? (temp + 1),
    humidity: c.relative_humidity_2m ?? 68,
    wind: c.wind_speed_10m ?? 11.4,
    uv: d.uv_index_max?.[safeIdx] ?? 5.4,
    sunrise: d.sunrise?.[0]?.slice(11, 16) || '06:48',
    sunset: d.sunset?.[0]?.slice(11, 16) || '17:39',
    hourly,
    daily,
  };
}

export async function fetchLocalLiveData() {
  const post = (path, body) =>
    fetch('/api/' + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }).then(r => (r.ok ? r.json() : null)).catch(() => null);

  const [wRes, nRes, vRes] = await Promise.all([
    post('weather', { lat: 22.5431, lon: 114.0579, name: '深圳' }),
    post('news', { channel: 'all' }),
    post('youtube/search', { query: 'AR smart glasses design', maxResults: 6 }),
  ]);

  const weather = (wRes?.data || wRes)?.current ? (wRes.data || wRes) : null;
  const fallbackNewsImg = INITIAL_NEWS[0].media.images[0];
  const news = nRes?.items?.length
    ? nRes.items.map((item, idx) =>
        idx === 0 && !(item.media?.images?.length)
          ? { ...item, media: { images: [fallbackNewsImg] } }
          : item
      )
    : null;
  const videos = vRes?.items?.length
    ? vRes.items.map((item, idx) =>
        item.media?.images?.[0]
          ? item
          : { ...item, media: { images: [INITIAL_VIDEOS[idx % INITIAL_VIDEOS.length].media.images[0]] } }
      )
    : null;

  return { weather, news, videos };
}
