import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Cloud,
  CloudLightning,
  CloudRain,
  Droplets,
  MapPin,
  Moon,
  Sun,
  Wind,
} from 'lucide-react';
import { CausticOrbCanvas, CelestialArcCanvas, StormCloudCanvas } from './CanvasEffects.jsx';
import { toUnit } from '../data/liveData.js';

const SPRING_SNAPPY = { type: 'spring', stiffness: 420, damping: 32, mass: 0.8 };
const SPRING_SOFT = { type: 'spring', stiffness: 260, damping: 26 };

function RollingNumber({ value, suffix = '', className = '' }) {
  return (
    <span className={`inline-flex items-baseline overflow-hidden ${className}`}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={String(value)}
          initial={{ y: 18, opacity: 0, filter: 'blur(6px)' }}
          animate={{ y: 0, opacity: 1, filter: 'blur(0px)' }}
          exit={{ y: -18, opacity: 0, filter: 'blur(6px)' }}
          transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
          className="inline-block tabular"
        >
          {value}
        </motion.span>
      </AnimatePresence>
      {suffix}
    </span>
  );
}

/**
 * REPLICA 1: Diana Larussa — 27774887 Weather Widget Animation (Storm Alert State)
 */
export function DianaStormReplica({ weather, unit }) {
  const [storm, setStorm] = useState(true);
  const [autoLoop, setAutoLoop] = useState(true);
  const [useLive, setUseLive] = useState(false);

  useEffect(() => {
    if (!autoLoop) return;
    const id = setInterval(() => setStorm(s => !s), 4400);
    return () => clearInterval(id);
  }, [autoLoop]);

  const city = useLive ? weather.city : 'Gdańsk';
  const region = useLive ? weather.region : 'Poland · Europe';
  const tempC = useLive ? (storm ? Math.max(15, Math.round(weather.temp) - 4) : Math.round(weather.temp)) : (storm ? 19 : 24);
  const displayTemp = toUnit(tempC, unit);

  return (
    <div className="flex flex-col gap-4 rounded-[28px] border border-black/8 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="font-mono-tech text-[11px] uppercase tracking-[0.12em] text-neutral-400">01 / DRIBBBLE 27774887</div>
          <h3 className="text-[16px] font-semibold tracking-tight text-neutral-900">Diana Larussa · Storm Alert State</h3>
        </div>
        <div className="flex items-center gap-1.5 text-[12px]">
          <button
            type="button"
            onClick={() => { setAutoLoop(false); setStorm(s => !s); }}
            className="rounded-full bg-neutral-100 px-3 py-1.5 font-medium text-neutral-700 hover:bg-neutral-200"
          >
            {storm ? '切平静态' : '触发暴雨预警'}
          </button>
          <button
            type="button"
            onClick={() => setAutoLoop(a => !a)}
            className={`rounded-full px-3 py-1.5 font-medium transition ${autoLoop ? 'bg-neutral-900 text-white' : 'bg-neutral-100 text-neutral-600'}`}
          >
            {autoLoop ? '自动循环中' : '手动控制'}
          </button>
          <button
            type="button"
            onClick={() => setUseLive(v => !v)}
            className={`rounded-full px-3 py-1.5 font-medium transition ${useLive ? 'bg-blue-600 text-white' : 'bg-neutral-100 text-neutral-600'}`}
          >
            {useLive ? '深圳实况' : '原作 Gdańsk'}
          </button>
        </div>
      </div>

      {/* 1:1 Studio Presentation Canvas */}
      <div className="relative flex min-h-[410px] items-center justify-center rounded-[22px] bg-[#F5F6F8] p-8">
        <motion.div
          animate={{
            background: storm
              ? 'linear-gradient(176deg, #3a4a6b 0%, #273759 48%, #1d2b4a 100%)'
              : 'linear-gradient(176deg, #5c7599 0%, #2a78e8 52%, #1463e0 100%)',
          }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          onClick={() => { setAutoLoop(false); setStorm(s => !s); }}
          className="relative flex h-[324px] w-[324px] cursor-pointer flex-col justify-between overflow-hidden rounded-[58px] p-[30px] text-white select-none"
          style={{
            boxShadow: '0 28px 60px rgba(26, 44, 84, 0.24), inset 0 1px 0 rgba(255,255,255,0.22)',
          }}
        >
          <StormCloudCanvas storm={storm} />

          {/* Exact 2-column top header */}
          <div className="relative z-10 flex items-start justify-between">
            <div>
              <div className="text-[22px] font-medium leading-[1.15] tracking-[-0.02em]">{city}</div>
              <div className="mt-1 text-[13.5px] font-normal text-white/70">{region}</div>
            </div>
            <div className="text-right text-[13.5px] leading-[1.35] text-white/80 tabular">
              <div>20:28</div>
              <div className="text-white/65">Sat, May 9</div>
            </div>
          </div>

          {/* Oversized center-left temperature readout */}
          <div className="relative z-10 my-auto flex items-center justify-between pt-2">
            <div className="flex items-start leading-none">
              <RollingNumber
                value={displayTemp}
                className="text-[92px] font-normal tracking-[-0.05em]"
              />
              <span className="mt-2.5 ml-1 text-[28px] font-normal text-white/85">°{unit}</span>
            </div>
          </div>

          {/* Exact bottom solid amber storm warning pill (appears only in storm state) */}
          <div className="relative z-10 h-[40px] flex items-end">
            <AnimatePresence>
              {storm && (
                <motion.div
                  initial={{ y: 24, opacity: 0, scale: 0.94 }}
                  animate={{ y: 0, opacity: 1, scale: 1 }}
                  exit={{ y: 18, opacity: 0, scale: 0.96 }}
                  transition={SPRING_SNAPPY}
                  className="flex w-full items-center justify-center rounded-full bg-[#F5BC42] px-4 py-2 text-[13.5px] font-semibold tracking-[-0.01em] text-[#1A1508] shadow-lg"
                >
                  {useLive ? '暴雨预警 · 持续至 22:00' : 'Storm warning until 22:00'}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

/**
 * REPLICA 2: Algirdas Jasaitis — 25236836 Weather App Widget (Day / Evening / Night Celestial Arc)
 */
export function AlgirdasCelestialReplica({ unit }) {
  const [scrub, setScrub] = useState(null); // 0..1 interactive sun/moon scrubber

  const cards = [
    {
      key: 'day',
      title: 'Day',
      sub: 'Mostly clear',
      tempC: 23,
      progress: scrub != null ? scrub : 0.64,
      bg: 'linear-gradient(135deg, #54BAFF 0%, #309EF9 52%, #1C88F2 100%)',
      offset: 'ml-auto',
    },
    {
      key: 'evening',
      title: 'Evening',
      sub: 'Golden hour',
      tempC: 14,
      progress: scrub != null ? scrub : 0.78,
      bg: 'linear-gradient(175deg, #5D6282 0%, #9E7C7E 36%, #DF9155 70%, #F78D34 100%)',
      offset: 'mx-auto -mt-6',
    },
    {
      key: 'night',
      title: 'Night',
      sub: 'Full moon',
      tempC: 8,
      progress: scrub != null ? scrub : 0.30,
      // Luminous moonlit slate-indigo (no dead pitch-black in optical mode)
      bg: 'linear-gradient(175deg, #252E44 0%, #1C2438 62%, #2B3650 100%)',
      offset: 'mr-auto -mt-6',
    },
  ];

  return (
    <div className="flex flex-col gap-4 rounded-[28px] border border-black/8 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="font-mono-tech text-[11px] uppercase tracking-[0.12em] text-neutral-400">02 / DRIBBBLE 25236836</div>
          <h3 className="text-[16px] font-semibold tracking-tight text-neutral-900">Algirdas Jasaitis · Day / Evening / Night Celestial Arc</h3>
        </div>
        <label className="flex items-center gap-2 rounded-full bg-neutral-100 px-3 py-1.5 text-[12px] font-medium text-neutral-700">
          <span>拖动天体轨道</span>
          <input
            type="range"
            min="0.14"
            max="0.86"
            step="0.01"
            value={scrub ?? 0.64}
            onChange={e => setScrub(Number(e.target.value))}
            className="w-24 accent-neutral-900"
          />
          {scrub != null && (
            <button type="button" onClick={() => setScrub(null)} className="text-[11px] text-neutral-500 underline">重置</button>
          )}
        </label>
      </div>

      {/* Exact diagonal cascade on cool-gray studio backdrop */}
      <div className="relative flex min-h-[410px] flex-col justify-center rounded-[22px] bg-[#E8EAEE] px-7 py-7">
        {cards.map((c, idx) => (
          <motion.div
            key={c.key}
            whileHover={{ y: -4, scale: 1.015 }}
            transition={SPRING_SOFT}
            className={`relative z-${(idx + 1) * 10} w-[82%] max-w-[388px] rounded-[42px] bg-[#F3F4F6] p-[9px] ${c.offset}`}
            style={{
              zIndex: idx + 1,
              boxShadow: '0 22px 46px rgba(24, 34, 56, 0.16), 0 4px 12px rgba(24, 34, 56, 0.08)',
            }}
          >
            {/* Concentric inner radius = 42 - 9 = 33px */}
            <div
              className="relative flex h-[142px] flex-col justify-between overflow-hidden rounded-[33px] px-6 py-5 text-white"
              style={{ background: c.bg }}
            >
              <CelestialArcCanvas progress={c.progress} variant={c.key} />
              <div className="relative z-10 flex items-start justify-between">
                <div>
                  <div className="text-[20px] font-medium leading-[1.15] tracking-[-0.02em]">{c.title}</div>
                  <div className="mt-0.5 text-[12.5px] text-white/70">{c.sub}</div>
                </div>
                <div className="text-[22px] font-normal tracking-[-0.02em] tabular">
                  {toUnit(c.tempC, unit)}
                  <span className="ml-1 text-white/65">{unit}°</span>
                </div>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

/**
 * REPLICA 3: Gabriel Seica — 27654242 Weather Widget Concept (Frosted Horizon Veil)
 */
export function GabrielHorizonReplica({ weather, unit: globalUnit, onUnitChange }) {
  const [localUnit, setLocalUnit] = useState(globalUnit);
  const [dayIdx, setDayIdx] = useState(0);
  const [useLive, setUseLive] = useState(false);

  useEffect(() => { setLocalUnit(globalUnit); }, [globalUnit]);

  const days = useLive
    ? weather.daily.slice(0, 4).map(d => ({ label: d.shortZh, tempC: Math.round((d.hi + d.lo) / 2), cond: weather.condZh, pal: d.rain > 40 ? 'storm' : 'sun' }))
    : [
        { label: 'Sat 15', tempC: 26, cond: 'Sunny', pal: 'sun' },
        { label: 'Sun 16', tempC: 24, cond: 'Golden', pal: 'evening' },
        { label: 'Mon 17', tempC: 19, cond: 'Stormy', pal: 'storm' },
        { label: 'Tue 18', tempC: 15, cond: 'Clear Night', pal: 'night' },
      ];

  const active = days[dayIdx] || days[0];
  const displayTemp = toUnit(active.tempC, localUnit);

  const pickUnit = (u) => {
    setLocalUnit(u);
    onUnitChange?.(u);
  };

  return (
    <div className="flex flex-col gap-4 rounded-[28px] border border-black/8 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="font-mono-tech text-[11px] uppercase tracking-[0.12em] text-neutral-400">03 / DRIBBBLE 27654242</div>
          <h3 className="text-[16px] font-semibold tracking-tight text-neutral-900">Gabriel Seica · Frosted Horizon Micro UI</h3>
        </div>
        <button
          type="button"
          onClick={() => setUseLive(v => !v)}
          className={`rounded-full px-3 py-1.5 text-[12px] font-medium transition ${useLive ? 'bg-amber-500 text-white' : 'bg-neutral-100 text-neutral-600'}`}
        >
          {useLive ? '深圳实况' : '原作 London'}
        </button>
      </div>

      {/* Exact 1:1 Studio Canvas with corner mono marks */}
      <div className="relative flex min-h-[430px] items-center justify-center rounded-[22px] bg-[#ECECEE] p-10">
        <span className="font-mono-tech absolute top-5 left-6 text-[11px] tracking-[0.14em] text-neutral-600">MICRO UI</span>
        <span className="font-mono-tech absolute top-5 right-6 text-[11px] tracking-[0.14em] text-neutral-600">09/10</span>
        <span className="font-mono-tech absolute bottom-5 left-6 text-[11px] tracking-[0.14em] text-neutral-600">GABRIEL.UX</span>
        <span className="font-mono-tech absolute right-6 bottom-5 text-[11px] tracking-[0.14em] text-neutral-600">2026</span>

        {/* 1:1 Centered White Rounded Card (352×352, rounded-[44px]) */}
        <div
          className="relative flex h-[352px] w-[352px] flex-col justify-between overflow-hidden rounded-[44px] bg-white"
          style={{
            boxShadow: '0 32px 64px rgba(18, 22, 34, 0.13), 0 4px 14px rgba(18, 22, 34, 0.05)',
          }}
        >
          {/* Flowing Volumetric Caustic Sun Sphere behind the frosted veil */}
          <CausticOrbCanvas palette={active.pal} />

          {/* Top Header: City + Spring-Sliding °C | °F Segmented Toggle */}
          <div className="relative z-20 flex items-start justify-between px-7 pt-6">
            <div>
              <div className="text-[22px] font-semibold leading-[1.15] tracking-[-0.025em] text-[#18191D]">
                {useLive ? weather.city : 'London'}
              </div>
              <div className="mt-1 text-[13.5px] font-normal text-[#8E929C]">
                {useLive ? active.label : 'Sat, 15 Aug'}
              </div>
            </div>

            <div className="relative flex rounded-[14px] bg-[#ECEEF2] p-[3px]">
              {['C', 'F'].map(u => (
                <button
                  key={u}
                  type="button"
                  onClick={() => pickUnit(u)}
                  className="relative z-10 w-[34px] rounded-[11px] py-1.5 text-center text-[13px] font-semibold outline-none focus-visible:ring-2 focus-visible:ring-neutral-400 transition-colors"
                  style={{ color: localUnit === u ? '#18191D' : '#8A8F99' }}
                >
                  {localUnit === u && (
                    <motion.span
                      layoutId="seica-unit-pill"
                      transition={SPRING_SNAPPY}
                      className="absolute inset-0 -z-10 rounded-[11px] bg-white shadow-sm"
                    />
                  )}
                  °{u}
                </button>
              ))}
            </div>
          </div>

          {/* Exact 50% Lower Horizontal Frosted Glass Horizon Veil */}
          <div
            className="optical-grain relative z-20 flex flex-col justify-between gap-4 px-7 pt-6 pb-6"
            style={{
              height: '51%',
              background: 'linear-gradient(180deg, rgba(255,255,255,0.46) 0%, rgba(255,255,255,0.72) 100%)',
              backdropFilter: 'blur(30px) saturate(145%)',
              WebkitBackdropFilter: 'blur(30px) saturate(145%)',
              borderTop: '1px solid rgba(255,255,255,0.92)',
            }}
          >
            <div className="flex items-baseline justify-between">
              <RollingNumber
                value={displayTemp}
                suffix={<span className="ml-0.5 font-semibold">°</span>}
                className="text-[62px] font-semibold leading-[0.94] tracking-[-0.045em] text-[#18191D]"
              />
              <AnimatePresence mode="wait">
                <motion.span
                  key={active.cond}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.22 }}
                  className="text-[22px] font-normal tracking-[-0.02em] text-[#2B2E35]"
                >
                  {active.cond}
                </motion.span>
              </AnimatePresence>
            </div>

            {/* 4-Day Spring-Sliding Pill Strip (Concentric rounded-[15px]) */}
            <div className="grid grid-cols-4 gap-1">
              {days.map((d, i) => (
                <button
                  key={d.label}
                  type="button"
                  onClick={() => setDayIdx(i)}
                  className="relative rounded-[15px] py-2.5 text-center text-[13px] font-medium outline-none focus-visible:ring-2 focus-visible:ring-neutral-400 transition-colors"
                  style={{ color: dayIdx === i ? '#18191D' : '#8A8F9A' }}
                >
                  {dayIdx === i && (
                    <motion.span
                      layoutId="seica-day-pill"
                      transition={SPRING_SNAPPY}
                      className="absolute inset-0 -z-10 rounded-[15px] bg-white"
                      style={{ boxShadow: '0 6px 18px rgba(18,22,34,0.08)' }}
                    />
                  )}
                  {d.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * REPLICA 4: QClay / Levi Wilson — 24480872 Weather Widget (Spatial Iridescent Glass)
 */
export function QClaySpatialReplica({ weather, unit }) {
  const [activeHr, setActiveHr] = useState(0);
  const [nightTint, setNightTint] = useState(false);

  const hours = [
    { time: '05:00 AM', tempC: 23, icon: Sun },
    { time: '06:00 AM', tempC: 20, icon: Cloud },
    { time: '07:00 AM', tempC: 17, icon: CloudRain },
    { time: '08:00 AM', tempC: 16, icon: CloudLightning },
  ];

  const curTemp = toUnit(hours[activeHr].tempC === 23 ? 16 : hours[activeHr].tempC, unit);

  return (
    <div className="flex flex-col gap-4 rounded-[28px] border border-black/8 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="font-mono-tech text-[11px] uppercase tracking-[0.12em] text-neutral-400">04 / DRIBBBLE 24480872</div>
          <h3 className="text-[16px] font-semibold tracking-tight text-neutral-900">Levi Wilson for QClay · Spatial Iridescent Glass</h3>
        </div>
        <button
          type="button"
          onClick={() => setNightTint(v => !v)}
          className="rounded-full bg-neutral-100 px-3 py-1.5 text-[12px] font-medium text-neutral-700 hover:bg-neutral-200"
        >
          {nightTint ? '切暮光沙漠景' : '切薄雾蓝调景'}
        </button>
      </div>

      {/* Exact Atmospheric Dusk Desert Canvas (No black!) */}
      <div
        className="relative flex min-h-[450px] flex-col items-center justify-between overflow-hidden rounded-[22px] px-6 py-5 text-white select-none transition-all duration-700"
        style={{
          background: nightTint
            ? 'radial-gradient(ellipse 80% 50% at 70% 18%, rgba(196, 174, 240, 0.72), transparent 62%), linear-gradient(180deg, #627aa8 0%, #8ea4cc 38%, #c7b4c8 68%, #857489 100%)'
            : 'radial-gradient(ellipse 85% 50% at 75% 20%, rgba(255, 206, 178, 0.78), transparent 62%), radial-gradient(ellipse 75% 50% at 20% 25%, rgba(145, 178, 224, 0.8), transparent 65%), linear-gradient(180deg, #87a3c7 0%, #b5c5dc 34%, #dfc4b6 64%, #9f7963 86%, #7d6253 100%)',
        }}
      >
        {/* Subtle giant watermark like QClay shot */}
        <div className="pointer-events-none absolute top-14 left-6 text-[56px] font-light leading-[1.02] tracking-[-0.03em] text-white/15">
          The Weather<br />(APP)
        </div>

        {/* Top Bar */}
        <div className="relative z-10 flex w-full items-center justify-between text-[12px]">
          <span className="font-medium tracking-tight text-white/90">QClay <span className="font-light text-white/70">Design</span></span>
          <button
            type="button"
            onClick={() => setNightTint(v => !v)}
            className="flex items-center gap-2 rounded-full border border-white/30 bg-white/18 px-2.5 py-1 backdrop-blur-md"
          >
            {nightTint ? <Moon size={13} strokeWidth={1.6} /> : <Sun size={13} strokeWidth={1.6} />}
            <span className="h-2.5 w-2.5 rounded-full bg-white/80" />
          </button>
          <div className="flex gap-1.5 text-[10px]">
            <span className="rounded-full border border-white/30 bg-white/14 px-2.5 py-0.5 backdrop-blur-sm">UI/UX</span>
            <span className="rounded-full border border-white/30 bg-white/14 px-2.5 py-0.5 backdrop-blur-sm">2024</span>
          </div>
        </div>

        {/* Right-edge floating outline glyphs */}
        <div className="pointer-events-none absolute right-5 top-1/2 hidden -translate-y-1/2 flex-col gap-3.5 text-white/70 sm:flex">
          <Sun size={18} strokeWidth={1.3} />
          <Cloud size={18} strokeWidth={1.3} />
          <CloudLightning size={18} strokeWidth={1.3} />
        </div>

        {/* Centered Iridescent Spatial Glass Card (Concentric: outer 34px, p-5=20px, inner 18px) */}
        <motion.div
          layout
          className="optical-grain glass-specular relative z-10 my-4 w-full max-w-[304px] overflow-hidden rounded-[34px] border border-white/42 p-5"
          style={{
            background: 'linear-gradient(142deg, rgba(247, 174, 176, 0.48) 0%, rgba(186, 178, 228, 0.36) 52%, rgba(132, 194, 242, 0.44) 100%)',
            backdropFilter: 'blur(30px) saturate(155%)',
            WebkitBackdropFilter: 'blur(30px) saturate(155%)',
          }}
        >
          {/* Vertical rotated right-edge condition label (QClay signature) */}
          <div
            className="absolute top-[42%] right-3.5 flex items-center gap-1.5 text-[11px] tracking-[0.04em] text-white/82"
            style={{ writingMode: 'vertical-rl', transform: 'translateY(-50%) rotate(180deg)' }}
          >
            <Cloud size={12} strokeWidth={1.5} />
            <span>Mostly Cloudy</span>
          </div>

          {/* Card Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-[14px] font-medium">
              <MapPin size={14} strokeWidth={1.6} />
              <span>London, UK</span>
            </div>
            <div className="flex flex-col gap-1 opacity-75">
              <span className="h-[1.5px] w-4 rounded-full bg-white" />
              <span className="h-[1.5px] w-3 self-end rounded-full bg-white" />
            </div>
          </div>
          <div className="mt-1 text-[10.5px] text-white/70">Today, Oct 18 · 5:10</div>

          {/* Ultra-light Hero Temperature */}
          <div className="mt-2 flex items-start">
            <RollingNumber
              value={curTemp}
              className="text-[76px] font-extralight leading-[0.95] tracking-[-0.04em]"
            />
            <span className="mt-2 ml-1 text-[24px] font-light text-white/85">°{unit}</span>
          </div>

          <div className="mt-2.5 inline-flex items-center gap-2.5 rounded-full border border-white/25 bg-white/16 px-3 py-1 text-[11px] font-medium backdrop-blur-sm">
            <span>↑ {toUnit(17, unit)}°</span>
            <span>↓ {toUnit(10, unit)}°</span>
          </div>

          {/* Nested 3-Column Translucent Summary Bar (Concentric rounded-[18px]) */}
          <div className="mt-4 grid grid-cols-3 gap-2 rounded-[18px] border border-white/28 bg-white/18 p-3 text-left backdrop-blur-md">
            <div>
              <div className="flex items-center gap-1 text-[11px] font-semibold">
                <Droplets size={11} strokeWidth={1.6} /> 23:00
              </div>
              <div className="mt-0.5 text-[9.5px] leading-[1.25] text-white/75">Slight chance of rain</div>
            </div>
            <div>
              <div className="flex items-center gap-1 text-[11px] font-semibold">
                <Wind size={11} strokeWidth={1.6} /> 14 km/h
              </div>
              <div className="mt-0.5 text-[9.5px] leading-[1.25] text-white/75">Gentle breeze now</div>
            </div>
            <div>
              <div className="flex items-center gap-1 text-[11px] font-semibold">
                <Sun size={11} strokeWidth={1.6} /> UVI 2
              </div>
              <div className="mt-0.5 text-[9.5px] leading-[1.25] text-white/75">Low sunburn risk</div>
            </div>
          </div>
        </motion.div>

        {/* Bottom Floating Circular Frosted Hourly Discs */}
        <div className="relative z-10 w-full max-w-[320px]">
          <div className="mb-2.5 text-[11.5px] font-medium text-white/88">Hourly Forecast</div>
          <div className="grid grid-cols-4 gap-2 text-center">
            {hours.map((h, i) => {
              const Icon = h.icon;
              const isAct = activeHr === i;
              return (
                <motion.button
                  key={h.time}
                  type="button"
                  whileHover={{ y: -3 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setActiveHr(i)}
                  className="flex flex-col items-center gap-1.5"
                >
                  <span
                    className={`flex h-[50px] w-[50px] items-center justify-center rounded-full border backdrop-blur-xl transition ${
                      isAct
                        ? 'border-white/75 bg-white/36 shadow-[0_0_24px_rgba(255,255,255,0.4)]'
                        : 'border-white/32 bg-white/18'
                    }`}
                  >
                    <Icon size={20} strokeWidth={1.45} />
                  </span>
                  <span className="text-[9.5px] text-white/75">{h.time}</span>
                  <span className="text-[14px] font-semibold tabular">{toUnit(h.tempC, unit)}°</span>
                </motion.button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
