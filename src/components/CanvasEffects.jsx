import React, { useEffect, useRef } from 'react';

/**
 * 1. Diana Larussa (27774887) Volumetric Drifting Cumulus Cloud + Real Forked Lightning Canvas
 * Renders soft multi-lobe volumetric cloud mist drifting across the upper right sky
 * plus realistic intermittent jagged forked lightning & sky-dome illumination during storm state.
 */
export function StormCloudCanvas({ storm = false, className = '' }) {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let raf = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    // Pre-defined multi-lobe volumetric cumulus puff cluster (upper-right sky like Diana's Gdańsk shot)
    const puffs = [
      { ox: 0.62, oy: 0.20, rx: 0.26, ry: 0.14, speed: 0.12, phase: 0.0, alpha: 0.42 },
      { ox: 0.78, oy: 0.16, rx: 0.30, ry: 0.17, speed: 0.09, phase: 1.3, alpha: 0.50 },
      { ox: 0.50, oy: 0.25, rx: 0.20, ry: 0.11, speed: 0.15, phase: 2.1, alpha: 0.34 },
      { ox: 0.90, oy: 0.24, rx: 0.25, ry: 0.14, speed: 0.10, phase: 3.4, alpha: 0.38 },
      { ox: 0.68, oy: 0.28, rx: 0.22, ry: 0.12, speed: 0.13, phase: 4.6, alpha: 0.30 },
    ];

    let nextFlashAt = 0.9;
    let flashPeakAt = -10;

    const draw = (nowMs) => {
      const t = nowMs / 1000;
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      let flashIntensity = 0;
      if (storm) {
        if (t > nextFlashAt) {
          flashPeakAt = t;
          nextFlashAt = t + 3.0 + Math.sin(t * 7.3) * 0.9;
        }
        const dt = t - flashPeakAt;
        if (dt >= 0 && dt < 0.55) {
          // Realistic double-strike lightning envelope
          const s1 = Math.exp(-Math.pow((dt - 0.06) / 0.055, 2));
          const s2 = 0.75 * Math.exp(-Math.pow((dt - 0.22) / 0.08, 2));
          flashIntensity = Math.min(1, s1 + s2);
        }
      }

      // Dynamic sky flash illumination when lightning strikes
      if (flashIntensity > 0.01) {
        const g = ctx.createRadialGradient(w * 0.74, h * 0.36, 0, w * 0.74, h * 0.36, w * 0.85);
        g.addColorStop(0, `rgba(225, 238, 255, ${(flashIntensity * 0.42).toFixed(3)})`);
        g.addColorStop(0.55, `rgba(148, 184, 255, ${(flashIntensity * 0.18).toFixed(3)})`);
        g.addColorStop(1, 'rgba(148, 184, 255, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }

      // Soft volumetric cumulus cloud bank drifting gently
      for (const p of puffs) {
        const cx = (p.ox + Math.sin(t * p.speed + p.phase) * 0.032) * w;
        const cy = (p.oy + Math.cos(t * p.speed * 0.7 + p.phase) * 0.012) * h;
        const rad = Math.max(p.rx * w, p.ry * h);
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(1, p.ry / p.rx);
        const cg = ctx.createRadialGradient(0, -rad * 0.14, rad * 0.06, 0, 0, rad);
        const lum = storm ? Math.round(188 + flashIntensity * 65) : 255;
        const baseAlpha = storm ? p.alpha * (0.68 + flashIntensity * 0.55) : p.alpha;
        cg.addColorStop(0, `rgba(${lum}, ${lum + (storm ? 8 : 0)}, 255, ${baseAlpha.toFixed(3)})`);
        cg.addColorStop(0.52, `rgba(${lum - 24}, ${lum - 14}, 244, ${(baseAlpha * 0.48).toFixed(3)})`);
        cg.addColorStop(1, 'rgba(210, 224, 245, 0)');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(0, 0, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Stylized pale-gold glowing lightning bolt on the right during storm state (Diana Larussa style)
      if (storm) {
        const boltAlpha = 0.24 + flashIntensity * 0.76;
        ctx.save();
        ctx.translate(w * 0.76, h * 0.38);
        const sc = Math.min(w, h) / 300;
        ctx.scale(sc, sc);
        ctx.shadowColor = `rgba(254, 240, 138, ${(0.55 + flashIntensity * 0.45).toFixed(2)})`;
        ctx.shadowBlur = (16 + flashIntensity * 26) * dpr;
        ctx.fillStyle = `rgba(254, 243, 182, ${boltAlpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(6, -34);
        ctx.lineTo(-16, 4);
        ctx.lineTo(-1, 4);
        ctx.lineTo(-8, 36);
        ctx.lineTo(18, -4);
        ctx.lineTo(3, -4);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [storm]);

  return <canvas ref={ref} className={`pointer-events-none absolute inset-0 h-full w-full ${className}`} />;
}

/**
 * 2. Gabriel Seica (27654242) Sculptural Flowing Volumetric Plasma Orb Canvas
 * Draws a softly glowing 3D orb with slow internal organic caustic waves & rosy-peach outer halo.
 * Designed to sit behind a real CSS backdrop-filter: blur(30px) frosted lower veil!
 */
export function CausticOrbCanvas({ palette = 'sun', className = '' }) {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let raf = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const palettes = {
      sun: {
        halo: ['rgba(255, 168, 128, 0.46)', 'rgba(255, 198, 132, 0.16)', 'rgba(255, 200, 150, 0)'],
        core: ['#FFF49A', '#FFD43E', '#FF9F2E', '#FF8243'],
        ribbonA: 'rgba(255, 249, 178, 0.55)',
        ribbonB: 'rgba(255, 130, 56, 0.42)',
      },
      evening: {
        halo: ['rgba(244, 138, 128, 0.46)', 'rgba(251, 164, 114, 0.18)', 'rgba(251, 164, 114, 0)'],
        core: ['#FFE5B8', '#FFA35C', '#EC6D76', '#B35D94'],
        ribbonA: 'rgba(255, 232, 192, 0.52)',
        ribbonB: 'rgba(217, 88, 122, 0.40)',
      },
      night: {
        halo: ['rgba(156, 184, 238, 0.42)', 'rgba(130, 158, 224, 0.15)', 'rgba(130, 158, 224, 0)'],
        core: ['#FFFFFF', '#DCE7FA', '#9EB4E0', '#6E84BD'],
        ribbonA: 'rgba(255, 255, 255, 0.58)',
        ribbonB: 'rgba(116, 142, 206, 0.36)',
      },
      storm: {
        halo: ['rgba(104, 148, 224, 0.45)', 'rgba(84, 120, 196, 0.16)', 'rgba(84, 120, 196, 0)'],
        core: ['#DCE9FF', '#8CB2EA', '#4C76C2', '#355494'],
        ribbonA: 'rgba(254, 240, 162, 0.42)',
        ribbonB: 'rgba(56, 92, 168, 0.44)',
      },
      focus: {
        halo: ['rgba(255, 128, 86, 0.44)', 'rgba(255, 164, 122, 0.15)', 'rgba(255, 164, 122, 0)'],
        core: ['#FFE0C4', '#FF8E58', '#F25548', '#D94158'],
        ribbonA: 'rgba(255, 235, 212, 0.50)',
        ribbonB: 'rgba(220, 58, 72, 0.40)',
      },
      budget: {
        halo: ['rgba(74, 222, 156, 0.40)', 'rgba(52, 211, 153, 0.14)', 'rgba(52, 211, 153, 0)'],
        core: ['#DCFCE8', '#6EE7B7', '#22C58B', '#0EA57A'],
        ribbonA: 'rgba(236, 255, 244, 0.52)',
        ribbonB: 'rgba(14, 159, 118, 0.36)',
      },
    };
    const pal = palettes[palette] || palettes.sun;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const draw = (nowMs) => {
      const t = nowMs / 1000;
      const w = canvas.width;
      const h = canvas.height;
      const cx = w * 0.5;
      const cy = h * 0.47;
      const r = Math.min(w, h) * 0.33;
      ctx.clearRect(0, 0, w, h);

      // Soft outer rosy-peach corona bloom
      const halo = ctx.createRadialGradient(cx, cy, r * 0.72, cx, cy, r * 1.56);
      halo.addColorStop(0, pal.halo[0]);
      halo.addColorStop(0.55, pal.halo[1]);
      halo.addColorStop(1, pal.halo[2]);
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 1.56, 0, Math.PI * 2);
      ctx.fill();

      // Clipped 3D sculptural sphere with flowing internal warm caustic ribbons
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.clip();

      const base = ctx.createRadialGradient(cx - r * 0.24, cy - r * 0.28, r * 0.08, cx, cy, r * 1.05);
      base.addColorStop(0, pal.core[0]);
      base.addColorStop(0.38, pal.core[1]);
      base.addColorStop(0.76, pal.core[2]);
      base.addColorStop(1, pal.core[3]);
      ctx.fillStyle = base;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

      // Slow-drifting organic caustic wave bands inside the sphere (Gabriel Seica micro-detail!)
      for (let k = 0; k < 2; k++) {
        ctx.save();
        const wx = cx + Math.sin(t * (0.45 + k * 0.18) + k * 2.4) * r * 0.26;
        const wy = cy + Math.cos(t * (0.38 + k * 0.14) + k * 1.6) * r * 0.22;
        ctx.translate(wx, wy);
        ctx.rotate(Math.sin(t * 0.25 + k) * 0.45 + (k ? -0.6 : 0.45));
        ctx.scale(1.45, 0.58);
        const rg = ctx.createRadialGradient(0, 0, r * 0.05, 0, 0, r * 0.85);
        rg.addColorStop(0, k === 0 ? pal.ribbonA : pal.ribbonB);
        rg.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.85, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [palette]);

  return <canvas ref={ref} className={`pointer-events-none absolute inset-0 h-full w-full ${className}`} />;
}

/**
 * 3. Algirdas Jasaitis (25236836) Sweeping Celestial Orbital Arc + Radiant Sun/Moon Orb Canvas
 * Wide diffused orbital path with tapered vertical fade and multi-layer scattered orb bloom.
 */
export function CelestialArcCanvas({ progress = 0.64, variant = 'day', className = '' }) {
  const ref = useRef(null);
  const targetRef = useRef(progress);
  const currentRef = useRef(progress);

  useEffect(() => {
    targetRef.current = Math.max(0.08, Math.min(0.92, progress));
  }, [progress]);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let raf = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const draw = (nowMs) => {
      const tSec = nowMs / 1000;
      // Smooth spring-like interpolation toward target progress
      currentRef.current += (targetRef.current - currentRef.current) * 0.12;
      const p = currentRef.current;

      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Quadratic horizon arc spanning bottom-left to bottom-right
      const x0 = w * 0.12, y0 = h * 1.06;
      const cx = w * 0.50, cy = h * 0.04;
      const x1 = w * 0.88, y1 = h * 1.06;

      // Soft diffused wide orbital arc fading downward
      const arcGrad = ctx.createLinearGradient(0, h * 0.42, 0, h);
      const isNight = variant === 'night';
      const isEvening = variant === 'evening';
      arcGrad.addColorStop(0, isNight ? 'rgba(235, 242, 255, 0.52)' : isEvening ? 'rgba(255, 240, 212, 0.68)' : 'rgba(255, 255, 255, 0.78)');
      arcGrad.addColorStop(0.7, isNight ? 'rgba(195, 210, 240, 0.16)' : 'rgba(255, 255, 255, 0.24)');
      arcGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');

      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = arcGrad;
      ctx.lineWidth = Math.max(8, h * 0.085);
      ctx.shadowColor = isNight ? 'rgba(220, 234, 255, 0.35)' : 'rgba(255, 255, 255, 0.45)';
      ctx.shadowBlur = 12 * dpr;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(cx, cy, x1, y1);
      ctx.stroke();
      ctx.restore();

      // Exact quadratic Bezier point for Sun/Moon orb
      const ox = (1 - p) * (1 - p) * x0 + 2 * (1 - p) * p * cx + p * p * x1;
      const oy = (1 - p) * (1 - p) * y0 + 2 * (1 - p) * p * cy + p * p * y1;
      const breathe = 1 + Math.sin(tSec * 2.1) * 0.04;
      const orbR = Math.max(9, h * 0.095);

      // Wide atmospheric light scatter halo
      const haloR = orbR * 3.8 * breathe;
      const halo = ctx.createRadialGradient(ox, oy, orbR * 0.25, ox, oy, haloR);
      if (isNight) {
        halo.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
        halo.addColorStop(0.28, 'rgba(218, 232, 255, 0.52)');
        halo.addColorStop(1, 'rgba(218, 232, 255, 0)');
      } else if (isEvening) {
        halo.addColorStop(0, 'rgba(255, 252, 235, 1)');
        halo.addColorStop(0.26, 'rgba(255, 206, 118, 0.72)');
        halo.addColorStop(0.62, 'rgba(255, 152, 62, 0.24)');
        halo.addColorStop(1, 'rgba(255, 140, 50, 0)');
      } else {
        halo.addColorStop(0, 'rgba(255, 246, 178, 1)');
        halo.addColorStop(0.28, 'rgba(255, 214, 72, 0.78)');
        halo.addColorStop(0.62, 'rgba(255, 198, 56, 0.22)');
        halo.addColorStop(1, 'rgba(255, 198, 56, 0)');
      }
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(ox, oy, haloR, 0, Math.PI * 2);
      ctx.fill();

      // Bright luminous orb core
      ctx.fillStyle = isNight ? '#FFFFFF' : isEvening ? '#FFF9EB' : '#FFE875';
      ctx.beginPath();
      ctx.arc(ox, oy, orbR, 0, Math.PI * 2);
      ctx.fill();

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [variant]);

  return <canvas ref={ref} className={`pointer-events-none absolute inset-0 h-full w-full ${className}`} />;
}
