import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  Calendar,
  Clock,
  Cloud,
  CloudLightning,
  CloudRain,
  Droplets,
  MapPin,
  Newspaper,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sun,
  Moon,
  Wallet,
  Wind,
} from 'lucide-react';
import { CausticOrbCanvas, CelestialArcCanvas, StormCloudCanvas } from './CanvasEffects.jsx';
import { toUnit } from '../data/liveData.js';

const SPRING = { type: 'spring', stiffness: 420, damping: 32, mass: 0.8 };

function WeatherGlyph({ code, mood, size = 18, strokeWidth = 1.5 }) {
  if (mood === 'night') return <Moon size={size} strokeWidth={strokeWidth} />;
  if (mood === 'storm' || Number(code) >= 95) return <CloudLightning size={size} strokeWidth={strokeWidth} />;
  if (Number(code) >= 51) return <CloudRain size={size} strokeWidth={strokeWidth} />;
  if (Number(code) <= 1) return <Sun size={size} strokeWidth={strokeWidth} />;
  return <Cloud size={size} strokeWidth={strokeWidth} />;
}

function RollingTemp({ value, suffix = '', className = '' }) {
  return (
    <span className={`inline-flex items-baseline overflow-hidden ${className}`}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={String(value)}
          initial={{ y: 14, opacity: 0, filter: 'blur(5px)' }}
          animate={{ y: 0, opacity: 1, filter: 'blur(0px)' }}
          exit={{ y: -14, opacity: 0, filter: 'blur(5px)' }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="inline-block tabular"
        >
          {value}
        </motion.span>
      </AnimatePresence>
      {suffix}
    </span>
  );
}

function WaveBars({ active = true, count = 11 }) {
  const heights = [8, 16, 11, 19, 13, 7, 17, 12, 18, 10, 14, 8, 16];
  return (
    <span className={`inline-flex h-5 items-center gap-[2.5px] ${active ? 'opacity-90' : 'opacity-35'}`}>
      {Array.from({ length: count }, (_, i) => (
        <i
          key={i}
          className={active ? 'wave-bar block w-[2px] rounded-full bg-current' : 'block w-[2px] rounded-full bg-current'}
          style={{ height: `${heights[i % heights.length]}px`, animationDelay: `${(i % 5) * 0.14}s` }}
        />
      ))}
    </span>
  );
}

function fmtPomo(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function fmtElapsed(durStr, pct) {
  const parts = String(durStr || '4:18').split(':').map(Number);
  const total = parts.length === 2 && parts.every(Number.isFinite) ? parts[0] * 60 + parts[1] : 258;
  const cur = Math.round((Math.max(0, Math.min(100, pct)) / 100) * total);
  return `${String(Math.floor(cur / 60)).padStart(2, '0')}:${String(cur % 60).padStart(2, '0')}`;
}

/**
 * Shared Optical Material Helpers — ZERO opaque black backgrounds anywhere inside glasses!
 * Every single style follows strict concentric corner-radius geometry:
 *   atmosphere / horizon / iridescent -> outer rounded-[34px], inner rounded-[18px] / rounded-[14px]
 *   nothing -> outer rounded-[24px], inner rounded-[12px]
 *   editorial -> outer rounded-[26px], inner rounded-[14px]
 */
function skyGradient(mood) {
  if (mood === 'evening') return 'linear-gradient(174deg, rgba(102,108,144,0.88) 0%, rgba(168,128,126,0.88) 38%, rgba(232,146,84,0.92) 72%, rgba(246,144,58,0.95) 100%)';
  if (mood === 'night') return 'linear-gradient(174deg, rgba(46,60,96,0.78) 0%, rgba(62,78,118,0.74) 55%, rgba(82,100,144,0.72) 100%)';
  if (mood === 'storm') return 'linear-gradient(174deg, rgba(64,82,118,0.88) 0%, rgba(44,62,102,0.88) 54%, rgba(36,52,90,0.90) 100%)';
  return 'linear-gradient(174deg, rgba(94,178,248,0.90) 0%, rgba(46,144,242,0.92) 55%, rgba(28,114,232,0.94) 100%)';
}

/* =====================================================================
   WIDGET BOARD (ALL 5 ZERO-BLACK OPTICAL STYLES)
   ===================================================================== */
function WidgetBoard({ skin, data, actions, layoutScope = 'single' }) {
  const { weather: w, news, videos, videoIdx, playingVideo, videoProgress, calendar, pomoSec, pomoTotal, pomoRunning, budget, unit, selectedDay } = data;
  const topNews = news[0] || {};
  const secondNews = news[1] || {};
  const vid = videos[videoIdx] || videos[0] || {};
  const nextEvt = calendar.find(c => c.status === 'current' || c.status === 'upcoming') || calendar[0];
  const spent = budget.entries.reduce((a, b) => a + b.amount, 0);
  const rem = budget.limit - spent;
  const remPct = Math.max(0, Math.min(100, Math.round((rem / budget.limit) * 100)));
  const pomoPct = pomoSec / pomoTotal;
  const displayTemp = toUnit(w.temp, unit);
  const orbPal = w.mood === 'evening' ? 'evening' : w.mood === 'night' ? 'night' : w.mood === 'storm' ? 'storm' : 'sun';

  /* --- 01 ATMOSPHERE (Diana 27774887 + Algirdas 25236836 + Missing U — ZERO black) --- */
  if (skin === 'atmosphere') {
    const frostedCard = {
      background: 'linear-gradient(160deg, rgba(255,255,255,0.28) 0%, rgba(235,242,255,0.18) 100%)',
      backdropFilter: 'blur(28px) saturate(145%)',
      WebkitBackdropFilter: 'blur(28px) saturate(145%)',
    };
    return (
      <div className="grid grid-cols-2 gap-3.5">
        {/* Diana Larussa Squircle Weather + Storm Alert */}
        <motion.article
          whileHover={{ y: -2 }}
          whileTap={{ scale: 0.985 }}
          onClick={() => actions.setSurface('weather')}
          className="glass-specular relative flex min-h-[246px] cursor-pointer flex-col justify-between overflow-hidden rounded-[34px] p-5 text-white"
          style={{ background: skyGradient(w.mood), backdropFilter: 'blur(20px)' }}
        >
          <StormCloudCanvas storm={w.mood === 'storm'} />
          <div className="relative z-10 flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="whitespace-nowrap text-[18px] font-medium leading-tight">{w.city}</div>
              <div className="mt-0.5 whitespace-nowrap text-[12.5px] text-white/75">{w.condZh}</div>
            </div>
            <div className="shrink-0 text-right text-[11.5px] leading-tight text-white/80 tabular">
              <div>{data.clock}</div>
              <div className="whitespace-nowrap text-white/65">{data.dateShort.split(' · ')[0]}</div>
            </div>
          </div>

          <div className="relative z-10 my-auto flex items-start pt-2">
            <RollingTemp value={displayTemp} className="text-[68px] font-normal leading-[0.94] tracking-[-0.045em]" />
            <span className="mt-1.5 ml-0.5 text-[22px] text-white/85">°{unit}</span>
          </div>

          <div className="relative z-10">
            <AnimatePresence mode="wait">
              {w.alert ? (
                <motion.div
                  key="alert"
                  initial={{ y: 12, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: 10, opacity: 0 }}
                  transition={SPRING}
                  className="truncate rounded-full bg-[#F5BC42] px-3 py-1.5 text-center text-[12px] font-semibold text-[#1A1508] shadow-md"
                >
                  {w.alert}
                </motion.div>
              ) : (
                <motion.div key="hl" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-[12.5px] text-white/80 tabular">
                  最高 {toUnit(w.hi, unit)}° · 最低 {toUnit(w.lo, unit)}°
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.article>

        {/* Diana Larussa Missing U Optical Media Card (Luminous slate-violet glass scrim, NO pitch black) */}
        <motion.article
          whileHover={{ y: -2 }}
          onClick={() => actions.setSurface('video')}
          className="glass-specular relative flex min-h-[246px] cursor-pointer flex-col justify-between overflow-hidden rounded-[34px] text-white"
        >
          <img
            src={vid.media?.images?.[0]}
            alt=""
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div
            className="absolute inset-0"
            style={{
              background: 'linear-gradient(180deg, rgba(38,52,82,0.34) 0%, rgba(36,48,74,0.22) 34%, rgba(34,46,72,0.78) 100%)',
              backdropFilter: 'blur(0.5px)',
            }}
          />
          <div className="relative z-10 flex h-full flex-col justify-between gap-2.5 p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="whitespace-nowrap text-[12px] font-medium text-white/85">{vid.sourcePlatform || 'GlassTube'}</span>
              <WaveBars active={playingVideo} count={7} />
            </div>

            <div className="mt-auto flex min-w-0 flex-col gap-2">
              <div className="min-w-0">
                <div className="truncate text-[11.5px] text-white/75">{vid.author}</div>
                <div className="mt-0.5 line-clamp-2 text-[15px] font-semibold leading-[1.28]">{vid.title}</div>
              </div>
              <div className="h-[3px] w-full overflow-hidden rounded-full bg-white/25">
                <div className="h-full rounded-full bg-white transition-all duration-500" style={{ width: `${videoProgress}%` }} />
              </div>
              <div className="flex items-center justify-between gap-1 text-[11px] text-white/80 tabular">
                <span>{fmtElapsed(vid.duration, videoProgress)}</span>
                <button
                  type="button"
                  onClick={e => { e.stopPropagation(); actions.toggleVideo(); }}
                  className="inline-flex items-center gap-1 rounded-full border border-white/30 bg-white/22 px-3 py-1 text-[11.5px] font-medium text-white backdrop-blur-md"
                >
                  {playingVideo ? <Pause size={11} /> : <Play size={11} />}
                  {playingVideo ? 'Pause' : 'Play'}
                </button>
                <span>{vid.duration || '04:18'}</span>
              </div>
            </div>
          </div>
        </motion.article>

        {/* Algirdas 25236836 Sweeping Celestial Orbital Arc with Tactile Off-White Rim */}
        <motion.article
          whileHover={{ y: -2 }}
          onClick={() => actions.setSurface('weather')}
          className="col-span-2 cursor-pointer rounded-[34px] bg-white/82 p-[7px] backdrop-blur-xl"
          style={{ boxShadow: '0 18px 40px rgba(34,48,78,0.14)' }}
        >
          {/* Concentric inner radius = 34 - 7 = 27px */}
          <div
            className="relative flex h-[150px] flex-col justify-between overflow-hidden rounded-[27px] px-6 py-4 text-white"
            style={{ background: skyGradient(w.mood) }}
          >
            <CelestialArcCanvas progress={w.sunPos} variant={w.mood} />
            <div className="relative z-10 flex items-start justify-between">
              <div>
                <div className="text-[19px] font-medium leading-tight tracking-[-0.02em]">{w.label} · {w.city}</div>
                <div className="mt-0.5 text-[12.5px] text-white/75">{w.condEn} · 日出 {w.sunrise} — 日落 {w.sunset}</div>
              </div>
              <div className="text-[24px] font-normal tabular">
                {displayTemp}<span className="ml-0.5 text-[16px] text-white/70">°{unit}</span>
              </div>
            </div>
          </div>
        </motion.article>

        {/* Full-Bleed Editorial News (Luminous indigo-mist scrim, NO black) */}
        <motion.article
          whileHover={{ y: -2 }}
          onClick={() => actions.setSurface('news')}
          className="glass-specular relative flex min-h-[192px] cursor-pointer flex-col justify-between overflow-hidden rounded-[34px] text-white"
          style={frostedCard}
        >
          {topNews.media?.images?.[0] && (
            <img src={topNews.media.images[0]} alt="" referrerPolicy="no-referrer" className="absolute inset-0 h-full w-full object-cover" />
          )}
          <div className="absolute inset-0" style={{ background: 'linear-gradient(180deg, rgba(42,58,88,0.42) 0%, rgba(36,50,80,0.78) 100%)' }} />
          <div className="relative z-10 flex h-full flex-col justify-between gap-2 p-5">
            <div className="flex items-center justify-between text-[12px] text-white/85">
              <span className="truncate font-medium">{topNews.sourceName || '实时新闻'}</span>
              <span className="shrink-0 opacity-80">{news.length} 篇</span>
            </div>
            <div className="min-w-0">
              <div className="line-clamp-2 text-[15px] font-semibold leading-[1.3]">{topNews.title}</div>
              <div className="mt-1.5 truncate text-[11.5px] text-white/72">{secondNews.title}</div>
            </div>
          </div>
        </motion.article>

        {/* Luminous Focus Orbital Arc (Twilight frosted sapphire, NO black) */}
        <motion.article
          whileHover={{ y: -2 }}
          onClick={() => actions.setSurface('productivity')}
          className="glass-specular relative flex min-h-[192px] cursor-pointer flex-col justify-between overflow-hidden rounded-[34px] border border-white/35 p-5 text-white"
          style={{
            background: 'linear-gradient(160deg, rgba(68,90,136,0.72) 0%, rgba(92,118,168,0.58) 100%)',
            backdropFilter: 'blur(26px)',
          }}
        >
          <CelestialArcCanvas progress={1 - pomoPct} variant="night" />
          <div className="relative z-10 flex flex-col gap-1">
            <div className="flex items-baseline justify-between gap-2">
              <span className="whitespace-nowrap text-[15px] font-medium">专注</span>
              <span className="whitespace-nowrap text-[20px] font-medium tabular">{fmtPomo(pomoSec)}</span>
            </div>
            <div className="whitespace-nowrap text-[11.5px] text-white/75">{pomoRunning ? '深度进行中' : '已暂停'}</div>
          </div>
        </motion.article>

        {/* Frosted Calendar + Budget Optical Bar */}
        <motion.article
          whileHover={{ y: -2 }}
          onClick={() => actions.setSurface('productivity')}
          className="glass-specular col-span-2 cursor-pointer rounded-[34px] border border-white/38 p-5 text-white"
          style={frostedCard}
        >
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="truncate text-[15px] font-semibold">{nextEvt.title}</div>
              <div className="mt-0.5 truncate text-[12px] text-white/78 tabular">{nextEvt.time} — {nextEvt.end} · {nextEvt.loc}</div>
            </div>
            <div className="shrink-0 text-right">
              <div className="text-[18px] font-semibold tabular">¥{rem.toLocaleString()}</div>
              <div className="text-[11.5px] text-white/75">东京预算余 {remPct}%</div>
            </div>
          </div>
          <div className="mt-3 h-[4px] w-full overflow-hidden rounded-full bg-white/25">
            <div className="h-full rounded-full bg-white" style={{ width: `${remPct}%` }} />
          </div>
        </motion.article>
      </div>
    );
  }

  /* --- 02 HORIZON (Gabriel Seica 27654242 — Flowing Caustic Orb + Frosted Veil, ZERO black) --- */
  if (skin === 'horizon') {
    const glassWhite = {
      background: 'rgba(255, 255, 255, 0.82)',
      backdropFilter: 'blur(26px) saturate(145%)',
      WebkitBackdropFilter: 'blur(26px) saturate(145%)',
      boxShadow: '0 20px 44px rgba(24, 34, 58, 0.12), inset 0 1px 0 rgba(255,255,255,0.95)',
    };
    return (
      <div className="grid grid-cols-2 gap-3.5">
        {/* Exact Gabriel Seica Hero Weather Chamber */}
        <article className="relative col-span-2 flex h-[306px] flex-col justify-between overflow-hidden rounded-[34px] border border-white/80 text-[#18191D]" style={glassWhite}>
          <CausticOrbCanvas palette={orbPal} />

          <div className="relative z-20 flex items-start justify-between px-6 pt-5">
            <button type="button" onClick={() => actions.setSurface('weather')} className="text-left">
              <div className="text-[20px] font-semibold leading-tight tracking-[-0.02em]">{w.city}</div>
              <div className="mt-0.5 text-[12.5px] text-[#7B808C]">{data.dateShort}{w.alert ? ' · 暴雨预警' : ''}</div>
            </button>

            <div className="relative flex rounded-[14px] bg-[#E8EBF0]/90 p-[3px]">
              {['C', 'F'].map(u => (
                <button
                  key={u}
                  type="button"
                  onClick={() => actions.setUnit(u)}
                  className="relative z-10 w-[32px] py-1 text-center text-[12px] font-semibold"
                  style={{ color: unit === u ? '#18191D' : '#858B97' }}
                >
                  {unit === u && (
                    <motion.span
                      layoutId={`hz-unit-${layoutScope}`}
                      transition={SPRING}
                      className="absolute inset-0 -z-10 rounded-[11px] bg-white shadow-sm"
                    />
                  )}
                  °{u}
                </button>
              ))}
            </div>
          </div>

          {/* Lower 50% Frosted Refraction Veil */}
          <div
            className="optical-grain relative z-20 flex flex-col justify-between gap-3 px-6 pt-5 pb-5"
            style={{
              height: '51%',
              background: 'linear-gradient(180deg, rgba(255,255,255,0.46) 0%, rgba(255,255,255,0.78) 100%)',
              backdropFilter: 'blur(30px) saturate(150%)',
              WebkitBackdropFilter: 'blur(30px) saturate(150%)',
              borderTop: '1px solid rgba(255,255,255,0.92)',
            }}
          >
            <div onClick={() => actions.setSurface('weather')} className="flex cursor-pointer items-baseline justify-between">
              <RollingTemp value={displayTemp} suffix="°" className="text-[54px] font-semibold leading-[0.94] tracking-[-0.045em] text-[#18191D]" />
              <span className="text-[19px] font-normal text-[#2D3138]">{w.condZh}</span>
            </div>

            <div className="grid grid-cols-4 gap-1">
              {w.daily.slice(0, 4).map((d, i) => (
                <button
                  key={d.iso}
                  type="button"
                  onClick={() => actions.setSelectedDay(i)}
                  className="relative py-2 text-center text-[12px] font-medium"
                  style={{ color: selectedDay === i ? '#18191D' : '#7E8490' }}
                >
                  {selectedDay === i && (
                    <motion.span
                      layoutId={`hz-day-${layoutScope}`}
                      transition={SPRING}
                      className="absolute inset-0 -z-10 rounded-[14px] bg-white shadow-sm"
                    />
                  )}
                  {d.shortZh}
                </button>
              ))}
            </div>
          </div>
        </article>

        {/* Horizon News Card (Image top + Frosted veil bottom) */}
        <motion.article
          whileHover={{ y: -2 }}
          onClick={() => actions.setSurface('news')}
          className="relative flex h-[214px] cursor-pointer flex-col justify-end overflow-hidden rounded-[34px] border border-white/80 text-[#18191D]"
          style={glassWhite}
        >
          {topNews.media?.images?.[0] ? (
            <img src={topNews.media.images[0]} alt="" referrerPolicy="no-referrer" className="absolute inset-x-0 top-0 h-[62%] w-full object-cover" />
          ) : (
            <CausticOrbCanvas palette="evening" />
          )}
          <div
            className="relative z-10 flex flex-col gap-1.5 px-5 py-4"
            style={{
              background: 'linear-gradient(180deg, rgba(255,255,255,0.68) 0%, rgba(255,255,255,0.92) 100%)',
              backdropFilter: 'blur(26px)',
              borderTop: '1px solid rgba(255,255,255,0.9)',
            }}
          >
            <div className="text-[11.5px] font-semibold text-[#7A808C]">{topNews.sourceName || '实时新闻'}</div>
            <div className="line-clamp-2 text-[14.5px] font-semibold leading-[1.3]">{topNews.title}</div>
          </div>
        </motion.article>

        {/* Horizon Video Card */}
        <motion.article
          whileHover={{ y: -2 }}
          onClick={() => actions.setSurface('video')}
          className="relative flex h-[214px] cursor-pointer flex-col justify-end overflow-hidden rounded-[34px] border border-white/80 text-[#18191D]"
          style={glassWhite}
        >
          <img src={vid.media?.images?.[0]} alt="" referrerPolicy="no-referrer" className="absolute inset-x-0 top-0 h-[62%] w-full object-cover" />
          <div
            className="relative z-10 flex flex-col gap-1.5 px-5 py-4"
            style={{
              background: 'linear-gradient(180deg, rgba(255,255,255,0.68) 0%, rgba(255,255,255,0.92) 100%)',
              backdropFilter: 'blur(26px)',
              borderTop: '1px solid rgba(255,255,255,0.9)',
            }}
          >
            <div className="flex items-center justify-between text-[11.5px] font-semibold text-[#7A808C]">
              <span className="truncate">{vid.sourcePlatform || 'GlassTube'}</span>
              <span className="tabular">{vid.duration || '04:18'}</span>
            </div>
            <div className="line-clamp-2 text-[14.5px] font-semibold leading-[1.3]">{vid.title}</div>
          </div>
        </motion.article>

        {/* Horizon Sculptural Focus Orb */}
        <motion.article
          whileHover={{ y: -2 }}
          onClick={() => actions.setSurface('productivity')}
          className="relative flex h-[196px] cursor-pointer flex-col justify-between overflow-hidden rounded-[34px] border border-white/80 text-[#18191D]"
          style={glassWhite}
        >
          <CausticOrbCanvas palette="focus" />
          <div className="relative z-20 px-5 pt-4">
            <div className="text-[16px] font-semibold">专注</div>
            <div className="text-[11.5px] text-[#7A808C]">{pomoRunning ? '进行中' : '已暂停'}</div>
          </div>
          <div
            className="relative z-20 flex items-baseline justify-between px-5 py-4"
            style={{ background: 'rgba(255,255,255,0.58)', backdropFilter: 'blur(26px)', borderTop: '1px solid rgba(255,255,255,0.9)' }}
          >
            <span className="text-[28px] font-semibold tracking-[-0.03em] tabular">{fmtPomo(pomoSec)}</span>
            <span className="text-[12px] text-[#7A808C]">25m</span>
          </div>
        </motion.article>

        {/* Horizon Sculptural Budget Orb */}
        <motion.article
          whileHover={{ y: -2 }}
          onClick={() => actions.setSurface('productivity')}
          className="relative flex h-[196px] cursor-pointer flex-col justify-between overflow-hidden rounded-[34px] border border-white/80 text-[#18191D]"
          style={glassWhite}
        >
          <CausticOrbCanvas palette="budget" />
          <div className="relative z-20 px-5 pt-4">
            <div className="text-[16px] font-semibold">东京预算</div>
            <div className="text-[11.5px] text-[#7A808C]">余 {remPct}%</div>
          </div>
          <div
            className="relative z-20 flex items-baseline justify-between gap-1 px-4 py-4"
            style={{ background: 'rgba(255,255,255,0.58)', backdropFilter: 'blur(26px)', borderTop: '1px solid rgba(255,255,255,0.9)' }}
          >
            <span className="whitespace-nowrap text-[22px] font-semibold tracking-[-0.03em] tabular">¥{rem.toLocaleString()}</span>
            <span className="shrink-0 whitespace-nowrap text-[11px] text-[#7A808C]">/ ¥{budget.limit}</span>
          </div>
        </motion.article>
      </div>
    );
  }

  /* --- 03 IRIDESCENT (QClay 24480872 + Apple visionOS — ZERO black) --- */
  if (skin === 'iridescent') {
    const warmGlass = {
      background: 'linear-gradient(144deg, rgba(235, 152, 162, 0.50) 0%, rgba(154, 148, 212, 0.44) 50%, rgba(102, 168, 228, 0.50) 100%)',
      backdropFilter: 'blur(30px) saturate(155%)',
      WebkitBackdropFilter: 'blur(30px) saturate(155%)',
    };
    const coolGlass = {
      background: 'linear-gradient(144deg, rgba(132, 174, 232, 0.44) 0%, rgba(164, 158, 218, 0.38) 54%, rgba(226, 166, 180, 0.40) 100%)',
      backdropFilter: 'blur(28px) saturate(150%)',
      WebkitBackdropFilter: 'blur(28px) saturate(150%)',
    };
    return (
      <div className="grid grid-cols-2 gap-3.5 text-white">
        {/* QClay Spatial Hero Weather */}
        <motion.article
          whileHover={{ y: -2 }}
          onClick={() => actions.setSurface('weather')}
          className="optical-grain glass-specular relative col-span-2 cursor-pointer overflow-hidden rounded-[34px] border border-white/45 p-5"
          style={warmGlass}
        >
          <div
            className="absolute top-[42%] right-4 flex items-center gap-1.5 whitespace-nowrap text-[11.5px] tracking-[0.06em] text-white/88"
            style={{ writingMode: 'vertical-rl', transform: 'translateY(-50%) rotate(180deg)' }}
          >
            <WeatherGlyph code={w.daily[0]?.code} mood={w.mood} size={13} />
            <span>{w.condZh}</span>
          </div>

          <div className="pr-6">
            <div className="flex items-center gap-1.5 text-[16px] font-medium">
              <MapPin size={15} strokeWidth={1.6} /> {w.city}, CN
            </div>
            <div className="mt-0.5 text-[11.5px] text-white/75">{data.dateShort} · {data.clock}</div>

            <div className="mt-2 flex items-start">
              <RollingTemp value={displayTemp} className="text-[76px] font-extralight leading-[0.94] tracking-[-0.04em]" />
              <span className="mt-2 ml-1 text-[24px] font-light text-white/85">°{unit}</span>
            </div>

            <div className="mt-2 inline-flex items-center gap-2.5 rounded-full border border-white/28 bg-white/18 px-3 py-1 text-[11.5px] font-medium backdrop-blur-sm">
              <span>↑ {toUnit(w.hi, unit)}°</span>
              <span>↓ {toUnit(w.lo, unit)}°</span>
              {w.alert && <span>· {w.alert}</span>}
            </div>

            {/* Concentric nested 3-col capsule (rounded-[18px]) */}
            <div className="mt-4 grid grid-cols-3 gap-2 rounded-[18px] border border-white/30 bg-white/20 p-3 backdrop-blur-md">
              <div>
                <div className="flex items-center gap-1 text-[12px] font-semibold"><Droplets size={12} /> {w.humidity}%</div>
                <div className="mt-0.5 text-[10.5px] text-white/78">体感 {toUnit(w.feels, unit)}°</div>
              </div>
              <div>
                <div className="flex items-center gap-1 text-[12px] font-semibold"><Wind size={12} /> {w.wind} km/h</div>
                <div className="mt-0.5 text-[10.5px] text-white/78">微风柔和</div>
              </div>
              <div>
                <div className="flex items-center gap-1 text-[12px] font-semibold"><Sun size={12} /> UVI {w.uv}</div>
                <div className="mt-0.5 text-[10.5px] text-white/78">日落 {w.sunset}</div>
              </div>
            </div>
          </div>
        </motion.article>

        {/* QClay Floating Circular Frosted Hourly Discs */}
        <div className="col-span-2 px-1 py-0.5">
          <div className="mb-2.5 text-[12.5px] font-medium text-white/92 drop-shadow-sm">逐小时预报</div>
          <div className="grid grid-cols-4 gap-2 text-center">
            {w.hourly.slice(0, 4).map((h, i) => (
              <motion.button
                key={h.time}
                type="button"
                whileHover={{ y: -3 }}
                onClick={() => actions.setSurface('weather')}
                className="flex flex-col items-center gap-1.5"
              >
                <span
                  className={`flex h-[54px] w-[54px] items-center justify-center rounded-full border backdrop-blur-2xl ${
                    i === 0
                      ? 'border-white/80 bg-white/36 shadow-[0_0_24px_rgba(255,255,255,0.42)]'
                      : 'border-white/38 bg-white/22'
                  }`}
                >
                  <WeatherGlyph code={h.code} mood={w.mood} size={22} strokeWidth={1.4} />
                </span>
                <span className="text-[11px] text-white/82">{i === 0 ? '现在' : h.time}</span>
                <span className="text-[14.5px] font-semibold tabular">{toUnit(h.temp, unit)}°</span>
              </motion.button>
            ))}
          </div>
        </div>

        {/* Iridescent News Card */}
        <motion.article
          whileHover={{ y: -2 }}
          onClick={() => actions.setSurface('news')}
          className="optical-grain glass-specular relative cursor-pointer overflow-hidden rounded-[34px] border border-white/40 p-5"
          style={coolGlass}
        >
          <div
            className="absolute top-1/2 right-3 whitespace-nowrap text-[10.5px] tracking-[0.06em] text-white/80"
            style={{ writingMode: 'vertical-rl', transform: 'translateY(-50%) rotate(180deg)' }}
          >
            {topNews.sourceName || '新闻'}
          </div>
          <div className="flex h-full flex-col justify-between gap-2.5 pr-4">
            <div className="text-[11.5px] font-medium text-white/80">实时要闻</div>
            <div className="line-clamp-2 text-[15px] font-semibold leading-[1.32]">{topNews.title}</div>
            <div className="rounded-[14px] border border-white/25 bg-white/16 px-3 py-2 text-[11.5px] leading-snug text-white/85">
              <span className="line-clamp-2">{secondNews.title}</span>
            </div>
          </div>
        </motion.article>

        {/* Iridescent Video Card (Concentric thumb rounded-[16px]) */}
        <motion.article
          whileHover={{ y: -2 }}
          onClick={() => actions.setSurface('video')}
          className="optical-grain glass-specular flex cursor-pointer flex-col justify-between gap-2.5 overflow-hidden rounded-[34px] border border-white/40 p-4"
          style={coolGlass}
        >
          <img src={vid.media?.images?.[0]} alt="" referrerPolicy="no-referrer" className="aspect-video w-full rounded-[18px] object-cover" />
          <div className="min-w-0 px-1">
            <div className="line-clamp-2 text-[14px] font-semibold leading-[1.3]">{vid.title}</div>
            <div className="mt-1 truncate text-[11px] text-white/78">{vid.author} · {vid.duration || '04:18'}</div>
          </div>
        </motion.article>

        {/* Iridescent Schedule + Focus + Budget Capsule */}
        <motion.article
          whileHover={{ y: -2 }}
          onClick={() => actions.setSurface('productivity')}
          className="optical-grain glass-specular col-span-2 cursor-pointer rounded-[34px] border border-white/42 p-4"
          style={warmGlass}
        >
          <div className="grid grid-cols-3 gap-2 rounded-[18px] border border-white/28 bg-white/18 p-3 backdrop-blur-md">
            <div className="min-w-0">
              <div className="text-[12.5px] font-semibold tabular">{nextEvt.time}</div>
              <div className="mt-0.5 line-clamp-2 text-[11px] text-white/82">{nextEvt.title}</div>
            </div>
            <div>
              <div className="text-[12.5px] font-semibold tabular">{fmtPomo(pomoSec)}</div>
              <div className="mt-0.5 text-[11px] text-white/82">番茄 · {pomoRunning ? '专注中' : '暂停'}</div>
            </div>
            <div>
              <div className="text-[12.5px] font-semibold tabular">¥{rem.toLocaleString()}</div>
              <div className="mt-0.5 text-[11px] text-white/82">预算余 {remPct}%</div>
            </div>
          </div>
        </motion.article>
      </div>
    );
  }

  /* --- 04 NOTHING / TE P-01 OPTICAL HUD (ZERO BLACK! Translucent luminous crystal + #FF4F00 orange) --- */
  if (skin === 'nothing') {
    const hudGlass = {
      background: 'rgba(252, 253, 255, 0.72)',
      backdropFilter: 'blur(26px) saturate(135%)',
      WebkitBackdropFilter: 'blur(26px) saturate(135%)',
      boxShadow: '0 14px 34px rgba(32, 40, 56, 0.10), inset 0 1px 0 rgba(255,255,255,0.92)',
    };
    const vals = w.hourly.map(h => h.temp);
    const minV = Math.min(...vals), maxV = Math.max(...vals), sp = Math.max(1, maxV - minV);
    const pts = vals.map((v, i) => [14 + i * (372 / Math.max(1, vals.length - 1)), 60 - ((v - minV) / sp) * 40]);

    return (
      <div className="grid grid-cols-2 gap-3 text-[#14161A]">
        {/* Precision Optical Meteo Instrument (Concentric: outer 24px, p-4, inner 12px) */}
        <motion.article
          whileHover={{ y: -2 }}
          onClick={() => actions.setSurface('weather')}
          className="col-span-2 cursor-pointer overflow-hidden rounded-[24px] border border-white/85 p-4"
          style={{
            ...hudGlass,
            backgroundImage: 'radial-gradient(rgba(20,22,26,0.11) 1px, transparent 1px)',
            backgroundSize: '14px 14px',
          }}
        >
          <div className="font-mono-tech flex items-center justify-between gap-2 border-b border-dashed border-black/14 pb-2.5 text-[10.5px] tracking-[0.09em] text-[#5C626E]">
            <span className="flex items-center gap-1.5 whitespace-nowrap">
              <i className="inline-block h-2 w-2 rounded-full bg-[#FF4F00]" />
              WEATHER · {w.city}
            </span>
            <span className="truncate">{data.clock} · {w.condEn.toUpperCase()}</span>
          </div>

          <div className="mt-3 mb-1.5 flex items-end justify-between">
            <div className="font-mono-tech flex items-baseline">
              <RollingTemp value={displayTemp} className="text-[60px] font-normal leading-[0.94] tracking-[-0.04em]" />
              <span className="ml-1 text-[22px] font-semibold text-[#FF4F00]">°{unit}</span>
            </div>
            <div className="font-mono-tech text-right text-[11.5px] leading-[1.6] text-[#4E5460]">
              <div>HI {toUnit(w.hi, unit)}° / LO {toUnit(w.lo, unit)}°</div>
              <div>HUM {w.humidity}% · WND {w.wind}KMH</div>
            </div>
          </div>

          {w.alert && (
            <div className="font-mono-tech mb-2 rounded-[12px] bg-[#FF4F00] px-3 py-1.5 text-[11.5px] font-semibold text-white">
              ! {w.alert}
            </div>
          )}

          <svg viewBox="0 0 400 74" className="h-[68px] w-full" aria-hidden="true">
            <line x1="14" y1="20" x2="386" y2="20" stroke="rgba(20,22,26,0.12)" strokeDasharray="2 6" />
            <line x1="14" y1="60" x2="386" y2="60" stroke="rgba(20,22,26,0.12)" strokeDasharray="2 6" />
            <polyline points={pts.map(p => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ')} fill="none" stroke="#14161A" strokeWidth="1.8" strokeLinejoin="round" />
            {pts.map((p, i) => (
              <circle key={i} cx={p[0]} cy={p[1]} r={i === 0 ? 4.5 : 2.6} fill={i === 0 ? '#FF4F00' : '#14161A'} />
            ))}
          </svg>
        </motion.article>

        {/* Wire-Service News */}
        <motion.article
          whileHover={{ y: -2 }}
          onClick={() => actions.setSurface('news')}
          className="cursor-pointer rounded-[24px] border border-white/85 p-4"
          style={hudGlass}
        >
          <div className="font-mono-tech flex items-center justify-between gap-2 border-b border-dashed border-black/14 pb-2 text-[10.5px] tracking-[0.08em] text-[#5C626E]">
            <span className="flex items-center gap-1.5 whitespace-nowrap"><i className="inline-block h-1.5 w-1.5 rounded-full bg-[#FF4F00]" /> WIRE</span>
            <span className="shrink-0 tabular">{String(news.length).padStart(2, '0')}</span>
          </div>
          <div className="mt-1 divide-y divide-black/8">
            {news.slice(0, 3).map((n, i) => (
              <div key={n.id || i} className="grid grid-cols-[22px_minmax(0,1fr)] gap-1.5 py-2">
                <span className={`font-mono-tech text-[11px] ${i === 0 ? 'font-semibold text-[#FF4F00]' : 'text-[#7C828E]'}`}>0{i + 1}</span>
                <span className="line-clamp-2 text-[13px] font-medium leading-[1.32]">{n.title}</span>
              </div>
            ))}
          </div>
        </motion.article>

        {/* Optical Media Monitor (Concentric rounded-[12px] thumb & rounded-full progress) */}
        <motion.article
          whileHover={{ y: -2 }}
          onClick={() => actions.setSurface('video')}
          className="flex cursor-pointer flex-col justify-between gap-2.5 rounded-[24px] border border-white/85 p-4"
          style={hudGlass}
        >
          <div className="font-mono-tech flex items-center justify-between gap-2 border-b border-dashed border-black/14 pb-2 text-[10.5px] tracking-[0.08em] text-[#5C626E]">
            <span className="whitespace-nowrap">MEDIA</span>
            <span className="shrink-0 font-semibold text-[#FF4F00] tabular">{fmtElapsed(vid.duration, videoProgress)}</span>
          </div>
          <img src={vid.media?.images?.[0]} alt="" referrerPolicy="no-referrer" className="aspect-video w-full rounded-[12px] object-cover" />
          <div className="line-clamp-2 text-[13.5px] font-semibold leading-[1.3]">{vid.title}</div>
          <div className="h-[4px] w-full overflow-hidden rounded-full bg-black/10">
            <div className="h-full rounded-full bg-[#FF4F00]" style={{ width: `${videoProgress}%` }} />
          </div>
        </motion.article>

        {/* Focus Segmented Meter */}
        <motion.article
          whileHover={{ y: -2 }}
          onClick={() => actions.setSurface('productivity')}
          className="cursor-pointer rounded-[24px] border border-white/85 p-4"
          style={hudGlass}
        >
          <div className="font-mono-tech flex items-center justify-between border-b border-dashed border-black/14 pb-2 text-[10.5px] tracking-[0.08em] text-[#5C626E]">
            <span>FOCUS</span>
            <span className="font-semibold text-[#FF4F00]">{pomoRunning ? 'RUN' : 'HOLD'}</span>
          </div>
          <div className="font-mono-tech my-3 text-[34px] leading-none tracking-[-0.04em] tabular">{fmtPomo(pomoSec)}</div>
          <div className="grid h-2.5 grid-cols-14 gap-[3px]">
            {Array.from({ length: 14 }, (_, i) => (
              <i key={i} className={`rounded-[3px] ${i < Math.round(pomoPct * 14) ? 'bg-[#FF4F00]' : 'bg-black/10'}`} />
            ))}
          </div>
        </motion.article>

        {/* Budget Segmented Meter */}
        <motion.article
          whileHover={{ y: -2 }}
          onClick={() => actions.setSurface('productivity')}
          className="cursor-pointer rounded-[24px] border border-white/85 p-4"
          style={hudGlass}
        >
          <div className="font-mono-tech flex items-center justify-between gap-2 border-b border-dashed border-black/14 pb-2 text-[10.5px] tracking-[0.08em] text-[#5C626E]">
            <span className="whitespace-nowrap">BUDGET</span>
            <span className="shrink-0 tabular">{remPct}%</span>
          </div>
          <div className="font-mono-tech my-3 text-[30px] leading-none tracking-[-0.04em] tabular">¥{rem.toLocaleString()}</div>
          <div className="grid h-2.5 grid-cols-14 gap-[3px]">
            {Array.from({ length: 14 }, (_, i) => (
              <i key={i} className={`rounded-[3px] ${i < Math.round((remPct / 100) * 14) ? (i === 0 ? 'bg-[#FF4F00]' : 'bg-[#14161A]') : 'bg-black/10'}`} />
            ))}
          </div>
        </motion.article>
      </div>
    );
  }

  /* --- 06 HYBRID (01 Atmosphere Weather + 04 Optical P-01 News/Video/Calendar/Focus/Budget) --- */
  /* Unified concentric geometry across all cards: outer rounded-[28px], inner rounded-[14px] / [22px] */
  if (skin === 'hybrid') {
    const hudGlass = {
      background: 'rgba(252, 253, 255, 0.76)',
      backdropFilter: 'blur(26px) saturate(135%)',
      WebkitBackdropFilter: 'blur(26px) saturate(135%)',
      boxShadow: '0 14px 34px rgba(32, 40, 56, 0.10), inset 0 1px 0 rgba(255,255,255,0.92)',
    };
    return (
      <div className="grid grid-cols-2 gap-3.5 text-[#14161A]">
        {/* 01 Diana Larussa Atmospheric Weather Squircle (unified rounded-[28px]) */}
        <motion.article
          whileHover={{ y: -2 }}
          whileTap={{ scale: 0.985 }}
          onClick={() => actions.setSurface('weather')}
          className="glass-specular relative flex min-h-[238px] cursor-pointer flex-col justify-between overflow-hidden rounded-[28px] p-5 text-white"
          style={{ background: skyGradient(w.mood), backdropFilter: 'blur(20px)' }}
        >
          <StormCloudCanvas storm={w.mood === 'storm'} />
          <div className="relative z-10 flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="whitespace-nowrap text-[18px] font-medium leading-tight">{w.city}</div>
              <div className="mt-0.5 whitespace-nowrap text-[12.5px] text-white/75">{w.condZh}</div>
            </div>
            <div className="shrink-0 text-right text-[11.5px] leading-tight text-white/80 tabular">
              <div>{data.clock}</div>
              <div className="whitespace-nowrap text-white/65">{data.dateShort.split(' · ')[0]}</div>
            </div>
          </div>

          <div className="relative z-10 my-auto flex items-start pt-2">
            <RollingTemp value={displayTemp} className="text-[68px] font-normal leading-[0.94] tracking-[-0.045em]" />
            <span className="mt-1.5 ml-0.5 text-[22px] text-white/85">°{unit}</span>
          </div>

          <div className="relative z-10">
            <AnimatePresence mode="wait">
              {w.alert ? (
                <motion.div
                  key="hy-alert"
                  initial={{ y: 12, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: 10, opacity: 0 }}
                  transition={SPRING}
                  className="truncate rounded-full bg-[#F5BC42] px-3 py-1.5 text-center text-[12px] font-semibold text-[#1A1508] shadow-md"
                >
                  {w.alert}
                </motion.div>
              ) : (
                <motion.div key="hy-hl" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-[12.5px] text-white/82 tabular">
                  最高 {toUnit(w.hi, unit)}° · 最低 {toUnit(w.lo, unit)}°
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.article>

        {/* 04 Optical P-01 Media Monitor (unified rounded-[28px], inner rounded-[14px]) */}
        <motion.article
          whileHover={{ y: -2 }}
          onClick={() => actions.setSurface('video')}
          className="flex min-h-[238px] cursor-pointer flex-col justify-between gap-2.5 rounded-[28px] border border-white/85 p-4"
          style={hudGlass}
        >
          <div className="font-mono-tech flex items-center justify-between gap-2 border-b border-dashed border-black/14 pb-2 text-[10.5px] tracking-[0.08em] text-[#5C626E]">
            <span className="flex items-center gap-1.5 whitespace-nowrap"><i className="inline-block h-1.5 w-1.5 rounded-full bg-[#FF4F00]" /> MEDIA</span>
            <span className="shrink-0 font-semibold text-[#FF4F00] tabular">{fmtElapsed(vid.duration, videoProgress)}</span>
          </div>
          <div className="relative overflow-hidden rounded-[14px]">
            <img src={vid.media?.images?.[0]} alt="" referrerPolicy="no-referrer" className="aspect-video w-full object-cover" />
            <button
              type="button"
              onClick={e => { e.stopPropagation(); actions.toggleVideo(); }}
              className="absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-full bg-white/85 px-2.5 py-1 text-[11px] font-semibold text-[#14161A] backdrop-blur-md"
            >
              {playingVideo ? <Pause size={10} /> : <Play size={10} />}
              {playingVideo ? 'PAUSE' : 'PLAY'}
            </button>
          </div>
          <div className="line-clamp-2 text-[13.5px] font-semibold leading-[1.3]">{vid.title}</div>
          <div className="h-[4px] w-full overflow-hidden rounded-full bg-black/10">
            <div className="h-full rounded-full bg-[#FF4F00] transition-all duration-500" style={{ width: `${videoProgress}%` }} />
          </div>
        </motion.article>

        {/* 01 Algirdas Sweeping Celestial Orbital Arc (outer 28px, rim 6px -> concentric inner 22px) */}
        <motion.article
          whileHover={{ y: -2 }}
          onClick={() => actions.setSurface('weather')}
          className="col-span-2 cursor-pointer rounded-[28px] bg-white/84 p-[6px] backdrop-blur-xl"
          style={{ boxShadow: '0 16px 38px rgba(34,48,78,0.13)' }}
        >
          <div
            className="relative flex h-[142px] flex-col justify-between overflow-hidden rounded-[22px] px-6 py-4 text-white"
            style={{ background: skyGradient(w.mood) }}
          >
            <CelestialArcCanvas progress={w.sunPos} variant={w.mood} />
            <div className="relative z-10 flex items-start justify-between">
              <div>
                <div className="text-[18px] font-medium leading-tight tracking-[-0.02em]">{w.label} · {w.city}</div>
                <div className="mt-0.5 text-[12px] text-white/78">{w.condEn} · 日出 {w.sunrise} — 日落 {w.sunset}</div>
              </div>
              <div className="text-[23px] font-normal tabular">
                {displayTemp}<span className="ml-0.5 text-[15px] text-white/70">°{unit}</span>
              </div>
            </div>
          </div>
        </motion.article>

        {/* 04 Optical P-01 Wire-Service News */}
        <motion.article
          whileHover={{ y: -2 }}
          onClick={() => actions.setSurface('news')}
          className="cursor-pointer rounded-[28px] border border-white/85 p-4"
          style={hudGlass}
        >
          <div className="font-mono-tech flex items-center justify-between gap-2 border-b border-dashed border-black/14 pb-2 text-[10.5px] tracking-[0.08em] text-[#5C626E]">
            <span className="flex items-center gap-1.5 whitespace-nowrap"><i className="inline-block h-1.5 w-1.5 rounded-full bg-[#FF4F00]" /> WIRE</span>
            <span className="shrink-0 tabular">{String(news.length).padStart(2, '0')}</span>
          </div>
          <div className="mt-1 divide-y divide-black/8">
            {news.slice(0, 3).map((n, i) => (
              <div key={n.id || i} className="grid grid-cols-[22px_minmax(0,1fr)] gap-1.5 py-2">
                <span className={`font-mono-tech text-[11px] ${i === 0 ? 'font-semibold text-[#FF4F00]' : 'text-[#7C828E]'}`}>0{i + 1}</span>
                <span className="line-clamp-2 text-[13px] font-medium leading-[1.32]">{n.title}</span>
              </div>
            ))}
          </div>
        </motion.article>

        {/* 04 Optical P-01 Schedule Timeline Widget */}
        <motion.article
          whileHover={{ y: -2 }}
          onClick={() => actions.setSurface('productivity')}
          className="cursor-pointer rounded-[28px] border border-white/85 p-4"
          style={hudGlass}
        >
          <div className="font-mono-tech flex items-center justify-between gap-2 border-b border-dashed border-black/14 pb-2 text-[10.5px] tracking-[0.08em] text-[#5C626E]">
            <span className="flex items-center gap-1.5 whitespace-nowrap"><i className="inline-block h-1.5 w-1.5 rounded-full bg-[#FF4F00]" /> AGENDA</span>
            <span className="shrink-0 tabular">{nextEvt.time}</span>
          </div>
          <div className="mt-1 divide-y divide-black/8">
            {calendar.slice(1, 4).map(c => (
              <div key={c.id} className="flex items-start justify-between gap-2 py-2">
                <div className="min-w-0">
                  <div className="truncate text-[13px] font-semibold leading-tight">{c.title}</div>
                  <div className="mt-0.5 truncate text-[11px] text-[#666C78]">{c.loc}</div>
                </div>
                <span className={`font-mono-tech shrink-0 text-[11px] tabular ${c.status === 'current' ? 'font-semibold text-[#FF4F00]' : 'text-[#7C828E]'}`}>{c.time}</span>
              </div>
            ))}
          </div>
        </motion.article>

        {/* 04 Optical P-01 Focus Timer */}
        <motion.article
          whileHover={{ y: -2 }}
          onClick={() => actions.setSurface('productivity')}
          className="cursor-pointer rounded-[28px] border border-white/85 p-4"
          style={hudGlass}
        >
          <div className="font-mono-tech flex items-center justify-between gap-2 border-b border-dashed border-black/14 pb-2 text-[10.5px] tracking-[0.08em] text-[#5C626E]">
            <span>FOCUS</span>
            <span className="font-semibold text-[#FF4F00]">{pomoRunning ? 'RUN' : 'HOLD'}</span>
          </div>
          <div className="font-mono-tech my-3 text-[34px] leading-none tracking-[-0.04em] tabular">{fmtPomo(pomoSec)}</div>
          <div className="grid h-2.5 grid-cols-14 gap-[3px]">
            {Array.from({ length: 14 }, (_, i) => (
              <i key={i} className={`rounded-[3px] ${i < Math.round(pomoPct * 14) ? 'bg-[#FF4F00]' : 'bg-black/10'}`} />
            ))}
          </div>
        </motion.article>

        {/* 04 Optical P-01 Travel Budget */}
        <motion.article
          whileHover={{ y: -2 }}
          onClick={() => actions.setSurface('productivity')}
          className="cursor-pointer rounded-[28px] border border-white/85 p-4"
          style={hudGlass}
        >
          <div className="font-mono-tech flex items-center justify-between gap-2 border-b border-dashed border-black/14 pb-2 text-[10.5px] tracking-[0.08em] text-[#5C626E]">
            <span className="whitespace-nowrap">BUDGET</span>
            <span className="shrink-0 tabular">{remPct}%</span>
          </div>
          <div className="font-mono-tech my-3 text-[30px] leading-none tracking-[-0.04em] tabular">¥{rem.toLocaleString()}</div>
          <div className="grid h-2.5 grid-cols-14 gap-[3px]">
            {Array.from({ length: 14 }, (_, i) => (
              <i key={i} className={`rounded-[3px] ${i < Math.round((remPct / 100) * 14) ? (i === 0 ? 'bg-[#FF4F00]' : 'bg-[#14161A]') : 'bg-black/10'}`} />
            ))}
          </div>
        </motion.article>
      </div>
    );
  }

  /* --- 07 VISIONOS NATIVE (Apple Vision Pro HIG — Pure Achromatic Neutral Spatial Glass) --- */
  /* Strictly zero rainbow tint, zero black slabs. Concentric: outer 32px, inner platter 20px, pills full */
  if (skin === 'visionos') {
    const vpGlass = {
      background: 'linear-gradient(148deg, rgba(255, 255, 255, 0.30) 0%, rgba(255, 255, 255, 0.18) 100%)',
      backdropFilter: 'blur(44px) saturate(185%)',
      WebkitBackdropFilter: 'blur(44px) saturate(185%)',
      boxShadow: 'inset 0 1px 0.5px rgba(255,255,255,0.72), inset 0 0 0 1px rgba(255,255,255,0.28), 0 22px 48px rgba(18,26,44,0.16)',
    };
    const vpPlatter = {
      background: 'rgba(255, 255, 255, 0.16)',
      boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.34), inset 0 0 0 1px rgba(255,255,255,0.18)',
    };
    return (
      <div className="grid grid-cols-2 gap-3.5 text-white" style={{ textShadow: '0 1px 10px rgba(18, 26, 44, 0.22)' }}>
        {/* visionOS Native Weather Glass Window */}
        <motion.article
          whileHover={{ y: -2 }}
          onClick={() => actions.setSurface('weather')}
          className="optical-grain col-span-2 cursor-pointer overflow-hidden rounded-[32px] p-5 transition-colors hover:bg-white/10"
          style={vpGlass}
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5 text-[15px] font-semibold">
                <MapPin size={14} strokeWidth={1.7} /> {w.city}
              </div>
              <div className="mt-0.5 text-[12px] text-white/75">{w.condZh} · 最高 {toUnit(w.hi, unit)}° 最低 {toUnit(w.lo, unit)}°</div>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/18 backdrop-blur-md">
              <WeatherGlyph code={w.daily[0]?.code} mood={w.mood} size={20} strokeWidth={1.6} />
            </span>
          </div>

          <div className="my-2 flex items-end justify-between">
            <div className="flex items-start">
              <RollingTemp value={displayTemp} className="text-[66px] font-light leading-[0.94] tracking-[-0.04em]" />
              <span className="mt-1.5 ml-0.5 text-[24px] font-light text-white/85">°{unit}</span>
            </div>
            {w.alert ? (
              <span className="rounded-full bg-white/26 px-3.5 py-1.5 text-[12px] font-semibold text-white backdrop-blur-md">
                {w.alert}
              </span>
            ) : (
              <div className="text-right text-[12px] leading-[1.6] text-white/80 tabular">
                <div>体感 {toUnit(w.feels, unit)}°</div>
                <div>湿度 {w.humidity}%</div>
              </div>
            )}
          </div>

          {/* visionOS Nested Platter (concentric rounded-[20px]) */}
          <div className="mt-3 grid grid-cols-6 gap-1 rounded-[20px] px-3 py-2.5 text-center" style={vpPlatter}>
            {w.hourly.slice(0, 6).map((h, i) => (
              <div key={h.time} className={`rounded-[14px] py-1 ${i === 0 ? 'bg-white/22' : ''}`}>
                <div className="text-[10.5px] text-white/76">{i === 0 ? '现在' : h.time.slice(0, 2) + '时'}</div>
                <div className="my-1 flex justify-center"><WeatherGlyph code={h.code} mood={w.mood} size={15} /></div>
                <div className="text-[13px] font-semibold tabular">{toUnit(h.temp, unit)}°</div>
              </div>
            ))}
          </div>
        </motion.article>

        {/* visionOS News Platter */}
        <motion.article
          whileHover={{ y: -2 }}
          onClick={() => actions.setSurface('news')}
          className="optical-grain flex cursor-pointer flex-col justify-between gap-2.5 overflow-hidden rounded-[32px] p-5"
          style={vpGlass}
        >
          <div className="flex items-center justify-between text-[12px] text-white/80">
            <span className="inline-flex items-center gap-1.5 font-medium"><Newspaper size={13} /> {topNews.sourceName || '新闻'}</span>
            <span className="rounded-full bg-white/16 px-2 py-0.5 text-[10.5px] tabular">{news.length}</span>
          </div>
          <div className="line-clamp-2 text-[15px] font-semibold leading-[1.32]">{topNews.title}</div>
          <div className="rounded-[18px] px-3 py-2 text-[11.5px] leading-snug text-white/82" style={vpPlatter}>
            <span className="line-clamp-2">{secondNews.title}</span>
          </div>
        </motion.article>

        {/* visionOS Spatial Media Platter */}
        <motion.article
          whileHover={{ y: -2 }}
          onClick={() => actions.setSurface('video')}
          className="optical-grain flex cursor-pointer flex-col justify-between gap-2.5 overflow-hidden rounded-[32px] p-4"
          style={vpGlass}
        >
          <div className="relative overflow-hidden rounded-[20px]">
            <img src={vid.media?.images?.[0]} alt="" referrerPolicy="no-referrer" className="aspect-video w-full object-cover" />
            <button
              type="button"
              onClick={e => { e.stopPropagation(); actions.toggleVideo(); }}
              className="absolute right-2 bottom-2 flex h-8 w-8 items-center justify-center rounded-full bg-white/30 text-white backdrop-blur-xl transition hover:bg-white/45"
              style={{ boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.6)' }}
              aria-label="播放暂停"
            >
              {playingVideo ? <Pause size={13} /> : <Play size={13} />}
            </button>
          </div>
          <div className="min-w-0 px-1">
            <div className="line-clamp-2 text-[14px] font-semibold leading-[1.3]">{vid.title}</div>
            <div className="mt-1.5 h-[3.5px] w-full overflow-hidden rounded-full bg-white/22">
              <div className="h-full rounded-full bg-white" style={{ width: `${videoProgress}%` }} />
            </div>
          </div>
        </motion.article>

        {/* visionOS Schedule + Focus + Budget Unified Platter */}
        <motion.article
          whileHover={{ y: -2 }}
          onClick={() => actions.setSurface('productivity')}
          className="optical-grain col-span-2 cursor-pointer rounded-[32px] p-4"
          style={vpGlass}
        >
          <div className="grid grid-cols-3 gap-2">
            <div className="min-w-0 rounded-[20px] p-3" style={vpPlatter}>
              <div className="flex items-center gap-1 text-[11px] text-white/75"><Calendar size={11} /> {nextEvt.time}</div>
              <div className="mt-1 line-clamp-2 text-[12.5px] font-semibold leading-snug">{nextEvt.title}</div>
            </div>
            <div className="rounded-[20px] p-3" style={vpPlatter}>
              <div className="flex items-center gap-1 text-[11px] text-white/75"><Clock size={11} /> 专注</div>
              <div className="mt-1 text-[19px] font-semibold leading-tight tabular">{fmtPomo(pomoSec)}</div>
              <div className="mt-0.5 text-[10.5px] text-white/75">{pomoRunning ? '进行中' : '已暂停'}</div>
            </div>
            <div className="rounded-[20px] p-3" style={vpPlatter}>
              <div className="flex items-center gap-1 text-[11px] text-white/75"><Wallet size={11} /> 预算</div>
              <div className="mt-1 text-[17px] font-semibold leading-tight tabular">¥{rem.toLocaleString()}</div>
              <div className="mt-0.5 text-[10.5px] text-white/75">余 {remPct}%</div>
            </div>
          </div>
        </motion.article>
      </div>
    );
  }

  /* --- 05 EDITORIAL (Quiet Swiss Optical Alabaster Glass — ZERO BLACK!) --- */
  const paperGlass = {
    background: 'rgba(252, 249, 244, 0.78)',
    backdropFilter: 'blur(28px) saturate(130%)',
    WebkitBackdropFilter: 'blur(28px) saturate(130%)',
    boxShadow: '0 16px 38px rgba(38, 34, 28, 0.10), inset 0 1px 0 rgba(255,255,255,0.92)',
  };
  return (
    <div className="grid grid-cols-2 gap-3.5 text-[#1B1A17]">
      {/* Concentric outer 26px, p-5, inner 14px */}
      <motion.article
        whileHover={{ y: -2 }}
        onClick={() => actions.setSurface('weather')}
        className="col-span-2 cursor-pointer rounded-[26px] border border-white/85 p-5"
        style={paperGlass}
      >
        <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.1em] text-[#7A7468]">
          <span className="flex items-center gap-1.5"><i className="inline-block h-1.5 w-1.5 rounded-full bg-[#B5763B]" /> {w.city} · {w.condZh}</span>
          <span>{data.dateShort}</span>
        </div>
        <div className="my-3 flex items-baseline justify-between">
          <RollingTemp value={displayTemp} suffix="°" className="font-editorial text-[68px] leading-[0.94] tracking-[-0.02em]" />
          <div className="text-right text-[13px] leading-[1.6] text-[#6E685D] tabular">
            <div>最高 {toUnit(w.hi, unit)}° · 最低 {toUnit(w.lo, unit)}°</div>
            <div>湿度 {w.humidity}% · 体感 {toUnit(w.feels, unit)}°</div>
          </div>
        </div>
        {w.alert && <div className="mb-2 text-[12.5px] font-semibold text-[#B5763B]">▲ {w.alert}</div>}
        <div className="my-3 h-px bg-[#1B1A17]/10" />
        <div className="grid grid-cols-6 gap-1 text-center">
          {w.hourly.slice(0, 6).map((h, i) => (
            <div key={h.time}>
              <div className="text-[10.5px] text-[#7A7468]">{i === 0 ? '现在' : h.time.slice(0, 2) + '时'}</div>
              <div className="mt-1 text-[14.5px] font-medium tabular">{toUnit(h.temp, unit)}°</div>
            </div>
          ))}
        </div>
      </motion.article>

      <motion.article
        whileHover={{ y: -2 }}
        onClick={() => actions.setSurface('news')}
        className="flex cursor-pointer flex-col justify-between rounded-[26px] border border-white/85 p-5"
        style={paperGlass}
      >
        <div className="text-[11px] uppercase tracking-[0.09em] text-[#7A7468]">{topNews.sourceName || '精选速览'}</div>
        <div className="font-editorial my-2 line-clamp-2 text-[21px] leading-[1.28]">{topNews.title}</div>
        <div className="my-2 h-px bg-[#1B1A17]/10" />
        <div className="line-clamp-2 text-[12.5px] leading-[1.5] text-[#6E685D]">{topNews.excerpt || secondNews.title}</div>
      </motion.article>

      <motion.article
        whileHover={{ y: -2 }}
        onClick={() => actions.setSurface('video')}
        className="flex cursor-pointer flex-col justify-between gap-2 rounded-[26px] border border-white/85 p-4"
        style={paperGlass}
      >
        <img src={vid.media?.images?.[0]} alt="" referrerPolicy="no-referrer" className="aspect-video w-full rounded-[14px] object-cover saturate-[0.86]" />
        <div className="px-1">
          <div className="truncate text-[11px] uppercase tracking-[0.06em] text-[#7A7468]">{vid.author} · {vid.duration || '04:18'}</div>
          <div className="mt-1 line-clamp-2 text-[14.5px] font-medium leading-[1.32]">{vid.title}</div>
        </div>
      </motion.article>

      <motion.article
        whileHover={{ y: -2 }}
        onClick={() => actions.setSurface('productivity')}
        className="col-span-2 cursor-pointer divide-y divide-[#1B1A17]/10 rounded-[26px] border border-white/85 px-5 py-2"
        style={paperGlass}
      >
        <div className="flex items-baseline justify-between gap-3 py-2.5">
          <span className="text-[11.5px] uppercase tracking-[0.08em] text-[#7A7468]">接下来 · {nextEvt.time}</span>
          <strong className="truncate text-[14.5px] font-semibold">{nextEvt.title}</strong>
        </div>
        <div className="flex items-baseline justify-between gap-3 py-2.5">
          <span className="text-[11.5px] uppercase tracking-[0.08em] text-[#7A7468]">番茄专注</span>
          <strong className="text-[14.5px] font-semibold tabular">{fmtPomo(pomoSec)} · {pomoRunning ? '进行中' : '暂停'}</strong>
        </div>
        <div className="flex items-baseline justify-between gap-3 py-2.5">
          <span className="text-[11.5px] uppercase tracking-[0.08em] text-[#7A7468]">东京预算</span>
          <strong className="text-[14.5px] font-semibold tabular">¥{rem.toLocaleString()} / ¥{budget.limit.toLocaleString()}</strong>
        </div>
      </motion.article>
    </div>
  );
}

/* =====================================================================
   FULL APP WINDOWS (Weather, News, Video, Productivity) — ALL ZERO-BLACK
   ===================================================================== */
function getCardShell(skin) {
  if (skin === 'atmosphere') {
    return {
      cls: 'rounded-[34px] border border-white/38 text-white glass-specular',
      style: { background: 'linear-gradient(155deg, rgba(255,255,255,0.28) 0%, rgba(226,236,255,0.18) 100%)', backdropFilter: 'blur(28px) saturate(145%)' },
      sub: 'text-white/75',
      divider: 'divide-white/15',
      innerR: 'rounded-[18px]',
    };
  }
  if (skin === 'horizon') {
    return {
      cls: 'rounded-[34px] border border-white/82 text-[#18191D]',
      style: { background: 'rgba(255,255,255,0.82)', backdropFilter: 'blur(28px) saturate(145%)', boxShadow: '0 20px 44px rgba(24,34,58,0.12)' },
      sub: 'text-[#767C88]',
      divider: 'divide-black/8',
      innerR: 'rounded-[16px]',
    };
  }
  if (skin === 'iridescent') {
    return {
      cls: 'optical-grain glass-specular rounded-[34px] border border-white/44 text-white',
      style: { background: 'linear-gradient(144deg, rgba(232,150,162,0.48) 0%, rgba(154,148,214,0.42) 50%, rgba(102,168,228,0.48) 100%)', backdropFilter: 'blur(30px) saturate(155%)' },
      sub: 'text-white/78',
      divider: 'divide-white/18',
      innerR: 'rounded-[18px]',
    };
  }
  if (skin === 'nothing' || skin === 'hybrid') {
    const outerR = skin === 'hybrid' ? 'rounded-[28px]' : 'rounded-[24px]';
    const innerR = skin === 'hybrid' ? 'rounded-[14px]' : 'rounded-[12px]';
    return {
      cls: `${outerR} border border-white/85 text-[#14161A]`,
      style: { background: 'rgba(252,253,255,0.78)', backdropFilter: 'blur(26px) saturate(135%)', boxShadow: '0 14px 32px rgba(30,38,54,0.10)' },
      sub: 'text-[#626874]',
      divider: 'divide-black/10',
      innerR,
      isOpticalMono: true,
    };
  }
  if (skin === 'visionos') {
    return {
      cls: 'optical-grain rounded-[32px] text-white',
      style: {
        background: 'linear-gradient(148deg, rgba(255,255,255,0.30) 0%, rgba(255,255,255,0.18) 100%)',
        backdropFilter: 'blur(44px) saturate(185%)',
        WebkitBackdropFilter: 'blur(44px) saturate(185%)',
        boxShadow: 'inset 0 1px 0.5px rgba(255,255,255,0.72), inset 0 0 0 1px rgba(255,255,255,0.28), 0 22px 48px rgba(18,26,44,0.16)',
        textShadow: '0 1px 10px rgba(18,26,44,0.22)',
      },
      sub: 'text-white/78',
      divider: 'divide-white/18',
      innerR: 'rounded-[20px]',
    };
  }
  return {
    cls: 'rounded-[26px] border border-white/85 text-[#1B1A17]',
    style: { background: 'rgba(252,249,244,0.82)', backdropFilter: 'blur(28px)', boxShadow: '0 16px 36px rgba(38,34,28,0.10)' },
    sub: 'text-[#756F63]',
    divider: 'divide-[#1B1A17]/10',
    innerR: 'rounded-[14px]',
  };
}

function WeatherAppWindow({ skin, data, actions }) {
  const { weather: w, unit, selectedDay } = data;
  const shell = getCardShell(skin);
  const minAll = Math.min(...w.daily.map(d => d.lo));
  const maxAll = Math.max(...w.daily.map(d => d.hi));
  const span = Math.max(1, maxAll - minAll);
  const orbPal = w.mood === 'evening' ? 'evening' : w.mood === 'night' ? 'night' : w.mood === 'storm' ? 'storm' : 'sun';

  return (
    <div className="flex flex-col gap-3.5">
      {/* Hero tailored to each style */}
      {(skin === 'atmosphere' || skin === 'hybrid') ? (
        <div
          className={`glass-specular relative flex min-h-[250px] flex-col justify-between overflow-hidden ${skin === 'hybrid' ? 'rounded-[28px]' : 'rounded-[34px]'} p-6 text-white`}
          style={{ background: skyGradient(w.mood) }}
        >
          <StormCloudCanvas storm={w.mood === 'storm'} />
          <div className="relative z-10 flex items-start justify-between">
            <div>
              <div className="text-[24px] font-medium">{w.city}</div>
              <div className="text-[13px] text-white/75">{w.region}</div>
            </div>
            <div className="text-right text-[13px] text-white/80 tabular">{data.clock}<br />{data.dateShort}</div>
          </div>
          <div className="relative z-10 my-3 flex items-start">
            <RollingTemp value={toUnit(w.temp, unit)} className="text-[84px] font-normal leading-[0.94] tracking-[-0.045em]" />
            <span className="mt-2 ml-1 text-[26px] text-white/85">°{unit}</span>
          </div>
          {w.alert ? (
            <div className="relative z-10 rounded-full bg-[#F5BC42] px-4 py-2 text-center text-[13px] font-semibold text-[#1A1508]">{w.alert}</div>
          ) : (
            <div className="relative z-10 flex justify-between text-[13.5px] text-white/85">
              <span>{w.condZh} · 体感 {toUnit(w.feels, unit)}°</span>
              <span className="tabular">H {toUnit(w.hi, unit)}° · L {toUnit(w.lo, unit)}°</span>
            </div>
          )}
        </div>
      ) : skin === 'horizon' ? (
        <div className="relative flex h-[310px] flex-col justify-between overflow-hidden rounded-[34px] border border-white/82 text-[#18191D]" style={shell.style}>
          <CausticOrbCanvas palette={orbPal} />
          <div className="relative z-20 flex items-start justify-between px-6 pt-5">
            <div>
              <div className="text-[22px] font-semibold">{w.city}</div>
              <div className="text-[12.5px] text-[#767C88]">湿度 {w.humidity}% · 风速 {w.wind} km/h · UV {w.uv}</div>
            </div>
            <div className="flex rounded-[14px] bg-[#E8EBF0] p-[3px]">
              {['C', 'F'].map(u => (
                <button key={u} type="button" onClick={() => actions.setUnit(u)} className={`w-8 rounded-[11px] py-1 text-[12px] font-semibold ${unit === u ? 'bg-white text-[#18191D] shadow-sm' : 'text-[#7A808C]'}`}>°{u}</button>
              ))}
            </div>
          </div>
          <div className="optical-grain relative z-20 flex h-[50%] flex-col justify-between px-6 py-5" style={{ background: 'linear-gradient(180deg, rgba(255,255,255,0.48), rgba(255,255,255,0.82))', backdropFilter: 'blur(30px)', borderTop: '1px solid rgba(255,255,255,0.92)' }}>
            <div className="flex items-baseline justify-between">
              <RollingTemp value={toUnit(w.temp, unit)} suffix="°" className="text-[62px] font-semibold leading-none tracking-[-0.04em]" />
              <span className="text-[20px]">{w.condZh}</span>
            </div>
            <div className="grid grid-cols-4 gap-1">
              {w.daily.slice(0, 4).map((d, i) => (
                <button key={d.iso} type="button" onClick={() => actions.setSelectedDay(i)} className={`rounded-[14px] py-1.5 text-[12px] font-medium ${selectedDay === i ? 'bg-white text-[#18191D] shadow-sm' : 'text-[#7A808C]'}`}>{d.shortZh}</button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className={`p-6 ${shell.cls}`} style={shell.style}>
          <div className="flex items-start justify-between">
            <div>
              <div className={`text-[12px] ${shell.sub}`}>{w.city} · {w.condZh}</div>
              <div className={`mt-2 flex items-start ${skin === 'editorial' ? 'font-editorial' : skin === 'nothing' ? 'font-mono-tech' : ''}`}>
                <RollingTemp value={toUnit(w.temp, unit)} className={`text-[78px] leading-[0.94] tracking-[-0.04em] ${skin === 'iridescent' ? 'font-extralight' : 'font-normal'}`} />
                <span className={`mt-2 ml-1 text-[24px] ${skin === 'nothing' ? 'font-semibold text-[#FF4F00]' : 'opacity-80'}`}>°{unit}</span>
              </div>
            </div>
            <div className={`text-right text-[13px] leading-[1.7] tabular ${shell.sub}`}>
              <div>体感 {toUnit(w.feels, unit)}°</div>
              <div>湿度 {w.humidity}%</div>
              <div>日落 {w.sunset}</div>
            </div>
          </div>
        </div>
      )}

      {/* Celestial Arc Horizon Tile (zero black) */}
      <div
        className={`relative h-[142px] overflow-hidden p-5 ${skin === 'hybrid' ? 'rounded-[28px] border border-white/40 text-white glass-specular' : shell.cls}`}
        style={(skin === 'atmosphere' || skin === 'hybrid') ? { background: skyGradient(w.mood) } : shell.style}
      >
        <CelestialArcCanvas progress={w.sunPos} variant={w.mood} />
        <div className="relative z-10 flex items-center justify-between text-[13px]">
          <span className="font-medium">日出 {w.sunrise} — 日落 {w.sunset}</span>
          <span className={(skin === 'atmosphere' || skin === 'hybrid') ? 'text-white/78' : shell.sub}>UVI {w.uv} · 风速 {w.wind} km/h</span>
        </div>
      </div>

      {/* 7-Day Forecast List */}
      <div
        className={`p-5 ${skin === 'hybrid' ? 'rounded-[28px] border border-white/40 text-white glass-specular' : shell.cls}`}
        style={skin === 'hybrid' ? { background: 'linear-gradient(155deg, rgba(255,255,255,0.28) 0%, rgba(226,236,255,0.18) 100%)', backdropFilter: 'blur(28px) saturate(145%)' } : shell.style}
      >
        <div className={`mb-2 text-[12px] font-medium tracking-[0.06em] uppercase ${skin === 'hybrid' ? 'text-white/78' : shell.sub}`}>未来七日预报</div>
        <div className={`divide-y ${skin === 'hybrid' ? 'divide-white/15' : shell.divider}`}>
          {w.daily.map(d => {
            const left = ((d.lo - minAll) / span) * 100;
            const width = Math.max(12, ((d.hi - d.lo) / span) * 100);
            const mutedCls = skin === 'hybrid' ? 'text-white/75' : shell.sub;
            return (
              <div key={d.iso} className="grid grid-cols-[44px_24px_34px_minmax(0,1fr)_34px] items-center gap-2.5 py-2.5 text-[14px] tabular">
                <span className="font-medium">{d.labelZh}</span>
                <span className={mutedCls}><WeatherGlyph code={d.code} mood="day" size={17} /></span>
                <span className={`text-right ${mutedCls}`}>{toUnit(d.lo, unit)}°</span>
                <span className="relative h-[5px] rounded-full bg-current/15">
                  <span
                    className="absolute inset-y-0 rounded-full"
                    style={{
                      left: `${left}%`,
                      width: `${width}%`,
                      background: skin === 'nothing' ? '#FF4F00' : skin === 'editorial' ? '#B5763B' : 'linear-gradient(90deg, #60A5FA, #FBBF24)',
                    }}
                  />
                </span>
                <span className="text-right font-semibold">{toUnit(d.hi, unit)}°</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function NewsAppWindow({ skin, data }) {
  const [opened, setOpened] = useState(null);
  const [detailBody, setDetailBody] = useState('');
  const shell = getCardShell(skin);

  const openArticle = async (item) => {
    setOpened(item);
    setDetailBody(item.excerpt || '正在读取实时正文…');
    try {
      const r = await fetch('/api/news/detail', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: item.id, url: item.url || '', title: item.title }),
      });
      if (r.ok) {
        const d = await r.json();
        if (d?.body) setDetailBody(d.body);
      }
    } catch {}
  };

  if (opened) {
    return (
      <motion.article initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className={`flex flex-col gap-3.5 p-5 ${shell.cls}`} style={shell.style}>
        <div className="flex items-center justify-between">
          <button type="button" onClick={() => setOpened(null)} className="inline-flex items-center gap-1.5 rounded-full border border-current/25 px-3 py-1 text-[12.5px] font-medium">
            <ArrowLeft size={14} /> 返回列表
          </button>
          <span className={`text-[12px] ${shell.sub}`}>{opened.sourceName || '实时新闻'}</span>
        </div>
        <h2 className={`m-0 text-[20px] leading-[1.35] font-semibold ${skin === 'editorial' ? 'font-editorial text-[24px] font-normal' : ''}`}>{opened.title}</h2>
        {opened.media?.images?.[0] && (
          <img src={opened.media.images[0]} alt="" referrerPolicy="no-referrer" className={`aspect-video w-full object-cover ${shell.innerR}`} />
        )}
        <p className="m-0 whitespace-pre-wrap text-[14.5px] leading-[1.72] opacity-88">{detailBody.slice(0, 900)}</p>
      </motion.article>
    );
  }

  const lead = data.news[0] || {};
  const rest = data.news.slice(1, 7);

  return (
    <div className="flex flex-col gap-3.5">
      <motion.article whileHover={{ y: -2 }} onClick={() => openArticle(lead)} className={`cursor-pointer overflow-hidden ${shell.cls}`} style={shell.style}>
        {lead.media?.images?.[0] && (
          <img src={lead.media.images[0]} alt="" referrerPolicy="no-referrer" className="h-[168px] w-full object-cover" />
        )}
        <div className="p-5">
          <div className={`text-[11.5px] font-medium ${shell.sub}`}>{lead.sourceName || '实时头条'}</div>
          <h2 className={`mt-1.5 mb-1 text-[19px] leading-[1.32] font-semibold ${skin === 'editorial' ? 'font-editorial text-[23px] font-normal' : ''}`}>{lead.title}</h2>
          <p className={`m-0 line-clamp-2 text-[13px] leading-[1.5] ${shell.sub}`}>{lead.excerpt}</p>
        </div>
      </motion.article>

      <div className={`p-5 ${shell.cls}`} style={shell.style}>
        <div className={`divide-y ${shell.divider}`}>
          {rest.map((item, i) => (
            <button key={item.id || i} type="button" onClick={() => openArticle(item)} className="flex w-full items-start justify-between gap-3 py-3 text-left">
              <div className="min-w-0 flex-1">
                <div className={`text-[11.5px] ${shell.sub}`}>{item.sourceName}</div>
                <div className="mt-0.5 line-clamp-2 text-[14.5px] font-medium leading-[1.35]">{item.title}</div>
              </div>
              {(skin === 'nothing' || skin === 'hybrid') && <span className="font-mono-tech text-[11px] text-[#FF4F00]">0{i + 2}</span>}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function VideoAppWindow({ skin, data, actions }) {
  const vid = data.videos[data.videoIdx] || data.videos[0] || {};
  const shell = getCardShell(skin);

  return (
    <div className="flex flex-col gap-3.5">
      {/* Hero Optical Player */}
      <article className={`relative overflow-hidden ${shell.cls}`} style={shell.style}>
        <div className="relative aspect-video w-full overflow-hidden">
          <img src={vid.media?.images?.[0]} alt="" referrerPolicy="no-referrer" className="h-full w-full object-cover" />
          <div className="absolute inset-0" style={{ background: 'linear-gradient(180deg, rgba(38,52,82,0.18) 0%, rgba(34,46,72,0.68) 100%)' }} />
          <div className="absolute top-4 right-4 text-white"><WaveBars active={data.playingVideo} count={14} /></div>
          <button
            type="button"
            onClick={actions.toggleVideo}
            className="absolute bottom-4 left-4 inline-flex items-center gap-2 rounded-full border border-white/35 bg-white/24 px-4 py-2 text-[13px] font-medium text-white backdrop-blur-xl"
          >
            {data.playingVideo ? <Pause size={14} /> : <Play size={14} />}
            {data.playingVideo ? '正在播放' : '点击播放'}
          </button>
        </div>
        <div className="p-5">
          <div className="flex items-center justify-between gap-2 text-[12px]">
            <span className={shell.sub}>{vid.author} · {vid.sourcePlatform || 'GlassTube'}</span>
            <span className={`tabular ${(skin === 'nothing' || skin === 'hybrid') ? 'font-mono-tech text-[#FF4F00]' : shell.sub}`}>
              {fmtElapsed(vid.duration, data.videoProgress)} / {vid.duration || '04:18'}
            </span>
          </div>
          <h2 className={`mt-1.5 mb-3 text-[18px] leading-[1.32] font-semibold ${skin === 'editorial' ? 'font-editorial text-[22px] font-normal' : ''}`}>{vid.title}</h2>
          <div className="h-[4px] w-full overflow-hidden rounded-full bg-current/15">
            <div className="h-full rounded-full transition-all duration-500" style={{ width: `${data.videoProgress}%`, background: (skin === 'nothing' || skin === 'hybrid') ? '#FF4F00' : 'currentColor' }} />
          </div>
        </div>
      </article>

      {/* Queue */}
      <div className={`p-5 ${shell.cls}`} style={shell.style}>
        <div className={`mb-2 text-[12px] font-medium uppercase tracking-[0.06em] ${shell.sub}`}>待播队列</div>
        <div className={`divide-y ${shell.divider}`}>
          {data.videos.map((v, i) => (
            <button key={v.id || i} type="button" onClick={() => actions.pickVideo(i)} className="flex w-full items-center gap-3 py-2.5 text-left">
              <img src={v.media?.images?.[0]} alt="" referrerPolicy="no-referrer" className={`h-[44px] w-[78px] shrink-0 object-cover ${shell.innerR}`} />
              <div className="min-w-0 flex-1">
                <div className="line-clamp-2 text-[13.5px] font-medium leading-[1.3]">{v.title}</div>
                <div className={`mt-0.5 truncate text-[11.5px] ${shell.sub}`}>{v.author}</div>
              </div>
              {i === data.videoIdx && <span className="h-2 w-2 shrink-0 rounded-full bg-[#FF4F00]" />}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function ProductivityAppWindow({ skin, data, actions }) {
  const shell = getCardShell(skin);
  const spent = data.budget.entries.reduce((a, b) => a + b.amount, 0);
  const rem = data.budget.limit - spent;
  const remPct = Math.max(0, Math.min(100, Math.round((rem / data.budget.limit) * 100)));

  return (
    <div className="flex flex-col gap-3.5">
      {/* Interactive Pomodoro Card */}
      <article className={`relative overflow-hidden p-5 ${shell.cls}`} style={shell.style}>
        {skin === 'horizon' && <CausticOrbCanvas palette="focus" className="opacity-35" />}
        <div className="relative z-10 flex items-center justify-between gap-3">
          <div>
            <div className={`text-[12px] font-medium ${shell.sub}`}>番茄专注 · {data.pomoRunning ? '进行中' : '已暂停'}</div>
            <div className={`mt-1 text-[48px] leading-none tracking-[-0.04em] tabular ${(skin === 'nothing' || skin === 'hybrid') ? 'font-mono-tech' : skin === 'editorial' ? 'font-editorial' : 'font-medium'}`}>
              {fmtPomo(data.pomoSec)}
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button type="button" onClick={actions.togglePomo} className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-current/25 px-3.5 py-2 text-[12.5px] font-medium">
              {data.pomoRunning ? <Pause size={13} /> : <Play size={13} />}
              {data.pomoRunning ? '暂停' : '开始'}
            </button>
            <button type="button" onClick={actions.resetPomo} className="shrink-0 rounded-full border border-current/25 p-2" aria-label="重置">
              <RotateCcw size={13} />
            </button>
          </div>
        </div>
      </article>

      {/* Calendar Timeline */}
      <article className={`p-5 ${shell.cls}`} style={shell.style}>
        <div className={`mb-2 flex items-center justify-between text-[12px] font-medium ${shell.sub}`}>
          <span className="flex items-center gap-1.5"><Calendar size={13} /> 今日日程</span>
          <span>{data.dateShort}</span>
        </div>
        <div className={`divide-y ${shell.divider}`}>
          {data.calendar.map(c => (
            <div key={c.id} className={`flex items-center gap-3 py-2.5 ${c.status === 'past' ? 'opacity-50' : ''}`}>
              <span className={`font-mono-tech w-[48px] shrink-0 text-[12.5px] tabular ${c.status === 'current' && (skin === 'nothing' || skin === 'hybrid') ? 'font-semibold text-[#FF4F00]' : shell.sub}`}>{c.time}</span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[14.5px] font-medium">{c.title}</div>
                <div className={`truncate text-[11.5px] ${shell.sub}`}>{c.loc}</div>
              </div>
              {c.status === 'current' && <span className="shrink-0 rounded-full bg-[#FF4F00]/16 px-2.5 py-0.5 text-[11px] font-semibold text-[#FF4F00]">进行中</span>}
            </div>
          ))}
        </div>
      </article>

      {/* Travel Budget */}
      <article className={`p-5 ${shell.cls}`} style={shell.style}>
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className={`flex items-center gap-1.5 whitespace-nowrap text-[12px] ${shell.sub}`}><Wallet size={13} /> 东京预算 · 余 {remPct}%</div>
            <div className={`mt-1 whitespace-nowrap text-[30px] leading-none tracking-[-0.03em] tabular ${skin === 'editorial' ? 'font-editorial font-normal' : 'font-semibold'}`}>
              ¥{rem.toLocaleString()}
            </div>
          </div>
          <button type="button" onClick={actions.addExpense} className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-current/25 px-3 py-1.5 text-[12px] font-medium">
            <Plus size={13} /> 记一笔 ¥80
          </button>
        </div>
        <div className={`divide-y ${shell.divider}`}>
          {data.budget.entries.map(e => (
            <div key={e.id} className="flex items-center justify-between py-2 text-[13.5px]">
              <span>{e.title}</span>
              <strong className="tabular">− ¥{e.amount}</strong>
            </div>
          ))}
        </div>
      </article>
    </div>
  );
}

export function GlassesCanvas({ skin, surface, data, actions, layoutScope = 'single' }) {
  const lightStatus = skin === 'atmosphere' || skin === 'iridescent' || skin === 'visionos' || (skin === 'hybrid' && surface === 'weather');
  const vpNavItems = [
    { id: 'board', label: '看板' },
    { id: 'weather', label: '天气' },
    { id: 'news', label: '新闻' },
    { id: 'video', label: '视频' },
    { id: 'productivity', label: '效率' },
  ];
  return (
    <div className="flex min-h-full flex-col justify-between gap-3.5">
      <div className="flex flex-col gap-3.5">
        {/* Optical System Status Strip */}
        <div className={`flex items-center justify-between px-1.5 text-[13px] font-medium tabular ${lightStatus ? 'text-white drop-shadow-sm' : 'text-[#181A20]'}`}>
          <span>{data.clock}</span>
          <span className="flex items-center gap-2 opacity-80">
            <span>{(skin === 'nothing' || skin === 'hybrid') ? 'MUSE · LINK' : 'Muse 已连接'}</span>
            <span>84%</span>
          </span>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={`${skin}-${surface}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          >
            {surface === 'board' && <WidgetBoard skin={skin} data={data} actions={actions} layoutScope={layoutScope} />}
            {surface === 'weather' && <WeatherAppWindow skin={skin} data={data} actions={actions} />}
            {surface === 'news' && <NewsAppWindow skin={skin} data={data} />}
            {surface === 'video' && <VideoAppWindow skin={skin} data={data} actions={actions} />}
            {surface === 'productivity' && <ProductivityAppWindow skin={skin} data={data} actions={actions} />}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Apple visionOS Native Bottom Floating Ornament Pill + Window Grabber (pinned on all scrollable windows) */}
      {skin === 'visionos' && (
        <div className="sticky bottom-0 z-20 mt-2 flex flex-col items-center gap-2 pt-2 pb-0.5">
          <div
            className="inline-flex items-center gap-1 rounded-full p-1"
            style={{
              background: 'rgba(255, 255, 255, 0.24)',
              backdropFilter: 'blur(36px) saturate(180%)',
              boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.68), inset 0 0 0 1px rgba(255,255,255,0.26), 0 12px 28px rgba(18,26,44,0.18)',
            }}
          >
            {vpNavItems.map(item => {
              const on = surface === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => actions.setSurface(item.id)}
                  className="relative z-10 rounded-full px-3 py-1 text-[11.5px] font-medium whitespace-nowrap transition-colors"
                  style={{ color: on ? '#181A20' : '#FFFFFF' }}
                >
                  {on && (
                    <motion.span
                      layoutId={`vp-ornament-${layoutScope}`}
                      transition={SPRING}
                      className="absolute inset-0 -z-10 rounded-full bg-white/92 shadow-sm"
                    />
                  )}
                  {item.label}
                </button>
              );
            })}
          </div>
          <span className="h-[4.5px] w-24 rounded-full bg-white/55 shadow-sm" />
        </div>
      )}
    </div>
  );
}
