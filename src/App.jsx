import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, Check, Columns3, Copy, Layers, Smartphone, Sparkles } from 'lucide-react';
import {
  INITIAL_BUDGET,
  INITIAL_CALENDAR,
  INITIAL_NEWS,
  INITIAL_VIDEOS,
  INITIAL_WEATHER,
  WEEKDAYS_ZH,
  deriveWeatherModel,
  fetchLocalLiveData,
} from './data/liveData.js';
import { STYLE_SPECS } from './data/styleSpecs.js';
import {
  AlgirdasCelestialReplica,
  DianaStormReplica,
  GabrielHorizonReplica,
  QClaySpatialReplica,
} from './components/DribbbleReplicas.jsx';
import { GlassesCanvas } from './components/GlassesSurfaces.jsx';

const SPRING = { type: 'spring', stiffness: 450, damping: 34 };

const SURFACES = [
  { id: 'board', label: 'Widget 看板' },
  { id: 'weather', label: '天气窗口' },
  { id: 'news', label: '新闻窗口' },
  { id: 'video', label: '视频窗口' },
  { id: 'productivity', label: '日程 · 番茄 · 预算' },
];

const ENVIRONMENTS = [
  { id: 'dusk', label: '暮光实景', cls: 'env-dusk' },
  { id: 'daylight', label: '晴日街景', cls: 'env-daylight' },
  { id: 'interior', label: '明亮室内', cls: 'env-interior' },
];

const MOODS = [
  { id: 'live', label: '实况' },
  { id: 'day', label: '晴日' },
  { id: 'evening', label: '黄昏' },
  { id: 'night', label: '满月夜' },
  { id: 'storm', label: '暴雨预警' },
];

export default function App() {
  const [mode, setMode] = useState('single'); // 'replicas' | 'single' | 'compare'
  const [skin, setSkin] = useState('hybrid');
  const [surface, setSurface] = useState('board');
  const [orientation, setOrientation] = useState('portrait');
  const [envId, setEnvId] = useState('dusk');
  const [weatherOverride, setWeatherOverride] = useState('live');
  const [unit, setUnit] = useState('C');
  const [selectedDay, setSelectedDay] = useState(0);
  const [copiedId, setCopiedId] = useState('');
  const [openPromptInCompare, setOpenPromptInCompare] = useState('');

  const [rawWeather, setRawWeather] = useState(INITIAL_WEATHER);
  const [news, setNews] = useState(INITIAL_NEWS);
  const [videos, setVideos] = useState(INITIAL_VIDEOS);
  const [liveBanner, setLiveBanner] = useState('正在连接本地实况接口…');

  const [videoIdx, setVideoIdx] = useState(0);
  const [playingVideo, setPlayingVideo] = useState(true);
  const [videoProgress, setVideoProgress] = useState(42);
  const [pomoRunning, setPomoRunning] = useState(true);
  const [pomoSec, setPomoSec] = useState(18 * 60 + 42);
  const [budget, setBudget] = useState(INITIAL_BUDGET);
  const [clock, setClock] = useState(() =>
    new Date().toLocaleTimeString('zh-CN', { timeZone: 'Asia/Shanghai', hour: '2-digit', minute: '2-digit', hour12: false })
  );

  useEffect(() => {
    let active = true;
    fetchLocalLiveData().then(({ weather, news: n, videos: v }) => {
      if (!active) return;
      if (weather) setRawWeather(weather);
      if (n) setNews(n);
      if (v) setVideos(v);
      const t = weather?.current?.temperature_2m ?? INITIAL_WEATHER.current.temperature_2m;
      const modeTag = weather || n || v ? '本地实时数据已接入' : '独立演示数据模式';
      setLiveBanner(`${modeTag} · 深圳 ${Math.round(t)}° · 新闻 ${(n || INITIAL_NEWS).length} 条 · 视频 ${(v || INITIAL_VIDEOS).length} 条`);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const id = setInterval(() => {
      if (document.hidden) return;
      setClock(new Date().toLocaleTimeString('zh-CN', { timeZone: 'Asia/Shanghai', hour: '2-digit', minute: '2-digit', hour12: false }));
      if (pomoRunning) setPomoSec(s => (s > 0 ? s - 1 : 0));
      if (playingVideo) setVideoProgress(p => (p + 1) % 100);
    }, 1000);
    return () => clearInterval(id);
  }, [pomoRunning, playingVideo]);

  const weather = useMemo(
    () => deriveWeatherModel(rawWeather, weatherOverride, selectedDay),
    [rawWeather, weatherOverride, selectedDay]
  );

  const dateShort = useMemo(() => {
    const d = new Date();
    return `${d.getMonth() + 1}月${d.getDate()}日 · ${WEEKDAYS_ZH[d.getDay()]}`;
  }, []);

  const sharedData = useMemo(() => ({
    weather, news, videos, videoIdx, playingVideo, videoProgress,
    calendar: INITIAL_CALENDAR,
    pomoSec, pomoTotal: 25 * 60, pomoRunning,
    budget, unit, selectedDay, clock, dateShort,
  }), [weather, news, videos, videoIdx, playingVideo, videoProgress, pomoSec, pomoRunning, budget, unit, selectedDay, clock, dateShort]);

  const actions = useMemo(() => ({
    setSurface,
    setUnit,
    setSelectedDay,
    toggleVideo: () => setPlayingVideo(p => !p),
    pickVideo: idx => { setVideoIdx(idx); setVideoProgress(10); setPlayingVideo(true); },
    togglePomo: () => setPomoRunning(p => !p),
    resetPomo: () => { setPomoRunning(false); setPomoSec(25 * 60); },
    addExpense: () => setBudget(b => ({
      ...b,
      entries: [...b.entries, { id: 'e' + Date.now(), title: '便利店与交通卡', amount: 80, cat: '日常' }],
    })),
  }), []);

  const copyPrompt = async (spec) => {
    try {
      await navigator.clipboard.writeText(spec.promptRules);
      setCopiedId(spec.id);
      setTimeout(() => setCopiedId(cur => (cur === spec.id ? '' : cur)), 2000);
    } catch {}
  };

  const envCls = ENVIRONMENTS.find(e => e.id === envId)?.cls || 'env-dusk';
  const activeSkinMeta = STYLE_SPECS.find(s => s.id === skin) || STYLE_SPECS[0];

  return (
    <div className="min-h-screen bg-[#ECEEF2] text-[#14161B]">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 border-b border-black/8 bg-white/88 px-5 py-3 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1720px] flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <a href="/os.html" className="inline-flex items-center gap-1.5 rounded-full bg-neutral-100 px-3 py-1.5 text-[12.5px] font-semibold text-neutral-800 hover:bg-neutral-200">
              <ArrowLeft size={14} /> 返回 Lego OS
            </a>
            <span className="h-4 w-px bg-black/10" />
            <div>
              <div className="flex items-center gap-2 text-[14.5px] font-semibold tracking-tight">
                <span>Beeper Style · 空间视觉 1:1 实验室</span>
                <span className="rounded-full bg-neutral-900 px-2 py-0.5 font-mono-tech text-[10px] font-medium text-white">React 19 + Motion + Canvas</span>
              </div>
              <div className="text-[11.5px] text-neutral-500">7 套光学风格（含 01+04 融合与 Vision Pro 原生）· 严格无黑底 · 同心圆角 · 完整设计提示词规范</div>
            </div>
          </div>

          <div className="relative flex rounded-full bg-[#ECEEF2] p-1">
            {[
              { id: 'replicas', label: '1:1 原作还原', icon: Sparkles },
              { id: 'single', label: '单机眼镜测试', icon: Smartphone },
              { id: 'compare', label: '七风格同屏对比', icon: Columns3 },
            ].map(tab => {
              const Icon = tab.icon;
              const on = mode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setMode(tab.id)}
                  className="relative z-10 inline-flex items-center gap-1.5 px-3.5 py-1.5 text-[12.5px] font-semibold transition-colors"
                  style={{ color: on ? '#14161B' : '#5E6470' }}
                >
                  {on && <motion.span layoutId="lab-mode-pill" transition={SPRING} className="absolute inset-0 -z-10 rounded-full bg-white shadow-sm" />}
                  <Icon size={13.5} />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Secondary Toolbar */}
      <div className="border-b border-black/8 bg-[#F7F8FA] px-5 py-2.5">
        <div className="mx-auto flex max-w-[1720px] flex-wrap items-center justify-between gap-3">
          {mode !== 'replicas' ? (
            <div className="flex flex-wrap items-center gap-2">
              {mode === 'single' && (
                <div className="flex flex-wrap gap-1.5">
                  {STYLE_SPECS.map(s => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setSkin(s.id)}
                      className={`rounded-2xl border px-3 py-1.5 text-left transition ${
                        skin === s.id
                          ? 'border-neutral-900 bg-neutral-900 text-white shadow-sm'
                          : 'border-black/8 bg-white text-neutral-800 hover:bg-neutral-50'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 text-[12px] font-semibold leading-tight">
                        <span>{s.name}</span>
                        {s.id === 'hybrid' && (
                          <span className={`rounded-full px-1.5 py-0.5 text-[9.5px] font-semibold ${skin === s.id ? 'bg-[#FF4F00] text-white' : 'bg-[#FF4F00]/12 text-[#FF4F00]'}`}>
                            融合
                          </span>
                        )}
                        {s.id === 'visionos' && (
                          <span className={`rounded-full px-1.5 py-0.5 text-[9.5px] font-semibold ${skin === s.id ? 'bg-white/20 text-white' : 'bg-neutral-200 text-neutral-700'}`}>
                            原生
                          </span>
                        )}
                      </div>
                      <div className={`max-w-[170px] truncate text-[10px] ${skin === s.id ? 'text-white/70' : 'text-neutral-500'}`}>{s.ref}</div>
                    </button>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap gap-1.5">
                {SURFACES.map(sf => (
                  <button
                    key={sf.id}
                    type="button"
                    onClick={() => setSurface(sf.id)}
                    className={`rounded-full border px-3 py-1.5 text-[12px] font-medium transition ${
                      surface === sf.id ? 'border-neutral-900 bg-neutral-900 text-white' : 'border-black/10 bg-white text-neutral-700 hover:bg-neutral-50'
                    }`}
                  >
                    {sf.label}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-[12.5px] text-neutral-600">
              <Layers size={14} className="text-neutral-900" />
              <span>4 组 Dribbble 1:1 交互还原（体积云/闪电、流体太阳球+磨砂折射面、弹簧滑动胶囊、虹彩玻璃+悬浮圆盘），均可直接交互</span>
            </div>
          )}

          {/* Mood + Environment + Unit Controls (Zero Black Environment) */}
          <div className="flex flex-wrap items-center gap-2 text-[12px]">
            {mode !== 'replicas' && (
              <div className="flex items-center gap-1 rounded-full border border-black/8 bg-white p-1">
                {ENVIRONMENTS.map(ev => (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => setEnvId(ev.id)}
                    className={`rounded-full px-2.5 py-1 text-[11.5px] font-medium ${envId === ev.id ? 'bg-neutral-900 text-white' : 'text-neutral-600'}`}
                  >
                    {ev.label}
                  </button>
                ))}
              </div>
            )}

            {mode === 'single' && (
              <div className="flex items-center gap-1 rounded-full border border-black/8 bg-white p-1">
                {[['portrait', '600×800'], ['landscape', '800×600']].map(([o, lbl]) => (
                  <button
                    key={o}
                    type="button"
                    onClick={() => setOrientation(o)}
                    className={`rounded-full px-2.5 py-1 text-[11.5px] font-medium ${orientation === o ? 'bg-neutral-900 text-white' : 'text-neutral-600'}`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            )}

            <div className="flex items-center gap-1 rounded-full border border-black/8 bg-white p-1">
              {MOODS.map(m => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setWeatherOverride(m.id)}
                  className={`rounded-full px-2.5 py-1 text-[11.5px] font-medium ${weatherOverride === m.id ? 'bg-neutral-900 text-white' : 'text-neutral-600'}`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-0.5 rounded-full border border-black/8 bg-white p-1">
              {['C', 'F'].map(u => (
                <button
                  key={u}
                  type="button"
                  onClick={() => setUnit(u)}
                  className={`rounded-full px-2.5 py-1 text-[11.5px] font-semibold ${unit === u ? 'bg-neutral-900 text-white' : 'text-neutral-600'}`}
                >
                  °{u}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="border-b border-black/6 bg-white/70 px-5 py-1.5 text-right font-mono-tech text-[11px] text-neutral-500">
        <div className="mx-auto max-w-[1720px]">{liveBanner}</div>
      </div>

      {/* MAIN CONTENT */}
      <main className="mx-auto max-w-[1720px] px-5 py-6 pb-16">
        {mode === 'replicas' && (
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <DianaStormReplica weather={weather} unit={unit} />
            <AlgirdasCelestialReplica unit={unit} />
            <GabrielHorizonReplica weather={weather} unit={unit} onUnitChange={setUnit} />
            <QClaySpatialReplica weather={weather} unit={unit} />
          </div>
        )}

        {mode === 'single' && (
          <div className="flex flex-col items-center justify-center gap-7 lg:flex-row lg:items-start">
            <div
              className="rounded-[44px] border border-black/10 p-4"
              style={{
                background: 'linear-gradient(155deg, #F9FAFB 0%, #E7ECEF 100%)',
                boxShadow: '0 28px 64px rgba(24, 30, 44, 0.14), inset 0 1px 0 #FFFFFF',
              }}
            >
              <div className="font-mono-tech mb-2.5 flex items-center justify-between px-2.5 text-[10.5px] tracking-[0.1em] text-neutral-500">
                <span>LEGO / P-01 · OPTICAL WAVEGUIDE</span>
                <span className="flex items-center gap-1.5 font-semibold text-neutral-800">
                  {activeSkinMeta.code}
                  <i className="inline-block h-2 w-2 rounded-full bg-[#FF4F00]" />
                </span>
              </div>

              <div
                className={`relative overflow-hidden rounded-[28px] transition-all duration-300 ${envCls}`}
                style={{
                  width: orientation === 'portrait' ? 600 : 800,
                  height: orientation === 'portrait' ? 800 : 600,
                  boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.45)',
                }}
              >
                <div className="no-scrollbar relative z-10 h-full w-full overflow-y-auto p-5 pb-8">
                  <GlassesCanvas skin={skin} surface={surface} data={sharedData} actions={actions} layoutScope="single" />
                </div>
              </div>
            </div>

            {/* Restored & Upgraded Design Spec + Copyable AI Prompt Rules Panel */}
            <aside className="flex w-full max-w-[430px] flex-col gap-4 rounded-[28px] border border-black/8 bg-white p-6 shadow-sm">
              <div>
                <div className="font-mono-tech text-[11px] uppercase tracking-[0.1em] text-[#FF4F00]">STYLE SPEC · {activeSkinMeta.code}</div>
                <h2 className="mt-1 text-[20px] font-semibold tracking-tight">{activeSkinMeta.name}</h2>
                <div className="mt-1 text-[12px] font-medium text-neutral-500">{activeSkinMeta.ref}</div>
                <p className="mt-2.5 text-[13.5px] leading-[1.62] text-neutral-700">{activeSkinMeta.summary}</p>
              </div>

              <div className="border-t border-black/8 pt-3.5">
                <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-neutral-400">空间优势</div>
                <ul className="mt-2 list-disc space-y-1.5 pl-4 text-[12.5px] leading-[1.55] text-neutral-700">
                  {activeSkinMeta.pros.map((item, i) => <li key={i}>{item}</li>)}
                </ul>
              </div>

              <div className="border-t border-black/8 pt-3.5">
                <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-neutral-400">眼镜落地注意点</div>
                <ul className="mt-2 list-disc space-y-1.5 pl-4 text-[12.5px] leading-[1.55] text-neutral-700">
                  {activeSkinMeta.watch.map((item, i) => <li key={i}>{item}</li>)}
                </ul>
              </div>

              <div className="border-t border-black/8 pt-3.5">
                <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-neutral-400">同心圆角与核心元素</div>
                <div className="mt-1.5 text-[12.5px] font-medium text-neutral-800">{activeSkinMeta.radiusRule}</div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {activeSkinMeta.tags.map(t => (
                    <span key={t} className="rounded-full bg-neutral-100 px-2.5 py-1 text-[11.5px] font-medium text-neutral-700">{t}</span>
                  ))}
                </div>
              </div>

              {/* Copyable Design Prompt Specification Rules */}
              <div className="border-t border-black/8 pt-3.5">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-neutral-500">风格提示词描述规则（Prompt Spec）</span>
                  <button
                    type="button"
                    onClick={() => copyPrompt(activeSkinMeta)}
                    className="inline-flex items-center gap-1 rounded-full bg-neutral-900 px-3 py-1 text-[11px] font-semibold text-white hover:bg-neutral-800"
                  >
                    {copiedId === activeSkinMeta.id ? <Check size={12} /> : <Copy size={12} />}
                    {copiedId === activeSkinMeta.id ? '已复制' : '复制规则'}
                  </button>
                </div>
                <pre className="no-scrollbar max-h-[210px] overflow-auto rounded-[16px] border border-black/8 bg-[#F6F7F9] p-3.5 font-mono-tech text-[11px] leading-[1.6] whitespace-pre-wrap text-neutral-700">
                  {activeSkinMeta.promptRules}
                </pre>
              </div>
            </aside>
          </div>
        )}

        {mode === 'compare' && (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {STYLE_SPECS.map(s => {
              const showRules = openPromptInCompare === s.id;
              return (
                <section key={s.id} className="flex flex-col overflow-hidden rounded-[28px] border border-black/8 bg-white shadow-sm">
                  <header className="flex items-center justify-between gap-2 border-b border-black/8 bg-[#FAFBFD] px-4 py-3">
                    <div className="min-w-0">
                      <div className="truncate text-[13.5px] font-semibold">{s.name}</div>
                      <div className="truncate text-[11px] text-neutral-500">{s.ref}</div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setOpenPromptInCompare(cur => (cur === s.id ? '' : s.id))}
                        className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${showRules ? 'border-neutral-900 bg-neutral-900 text-white' : 'border-black/12 bg-white text-neutral-700 hover:bg-neutral-100'}`}
                      >
                        提示词规则
                      </button>
                      <button
                        type="button"
                        onClick={() => { setSkin(s.id); setMode('single'); }}
                        className="rounded-full border border-black/12 bg-white px-2.5 py-1 text-[11px] font-semibold text-neutral-800 hover:bg-neutral-900 hover:text-white"
                      >
                        单机放大
                      </button>
                    </div>
                  </header>

                  {showRules && (
                    <div className="border-b border-black/8 bg-[#F7F8FA] p-3.5">
                      <div className="mb-1.5 flex items-center justify-between">
                        <span className="font-mono-tech text-[10.5px] font-semibold text-neutral-500">PROMPT SPEC · {s.code}</span>
                        <button
                          type="button"
                          onClick={() => copyPrompt(s)}
                          className="inline-flex items-center gap-1 rounded-full bg-neutral-900 px-2.5 py-0.5 text-[10.5px] font-semibold text-white"
                        >
                          {copiedId === s.id ? <Check size={11} /> : <Copy size={11} />}
                          {copiedId === s.id ? '已复制' : '复制'}
                        </button>
                      </div>
                      <pre className="no-scrollbar max-h-[160px] overflow-auto rounded-[12px] border border-black/8 bg-white p-2.5 font-mono-tech text-[10.5px] leading-[1.55] whitespace-pre-wrap text-neutral-700">
                        {s.promptRules}
                      </pre>
                    </div>
                  )}

                  <div className={`relative h-[660px] overflow-hidden ${envCls}`}>
                    <div className="no-scrollbar relative z-10 h-full w-full overflow-y-auto p-4 pb-6">
                      <GlassesCanvas skin={s.id} surface={surface} data={sharedData} actions={actions} layoutScope={`cmp-${s.id}`} />
                    </div>
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
