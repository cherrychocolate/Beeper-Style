/* Original SVG primitives & Style 01 Atmosphere Optical graphics. */
(function (root) {
  let gid = 0;
  const uid = p => `${p}${++gid}`;
  const paths = {
    grid: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
    cube: '<path d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M20.5 14.5A9 9 0 0 1 9.5 3.5a9 9 0 1 0 11 11Z"/>',
    cloud: '<path d="M7 18h11a4 4 0 0 0 .4-8A6.5 6.5 0 0 0 6 8a5 5 0 0 0 1 10Z"/>',
    rain: '<path d="M5 15a4 4 0 0 1 1-7 6 6 0 0 1 11-1 4 4 0 0 1 2 8M8 17l-1.5 3.5m7-3.5-1.5 3.5m7-3.5-1.5 3.5"/>',
    snow: '<path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 4l3 3 3-3M9 20l3-3 3 3"/>',
    wind: '<path d="M3 7h12a3 3 0 1 0-3-3M2 12h17a3 3 0 1 1-3 3M4 17h6a2 2 0 1 1-2 2"/>',
    drop: '<path d="M12 3S5 11 5 15.5a7 7 0 0 0 14 0C19 11 12 3 12 3Z"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 2v6m10-6v6M3 11h18m-14 4h3m4 0h3m-10 3h3"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
    arrow: '<path d="M4 12h16m-6-6 6 6-6 6"/>',
    play: '<polygon points="7,5 19,12 7,19" fill="currentColor" stroke="none"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    pin: '<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
    news: '<rect x="3" y="3" width="18" height="18" rx="3"/><rect x="6" y="6" width="5" height="5" rx="1"/><path d="M14 6h4m-4 4h4M6 15h12M6 18h8"/>',
    bolt: '<path d="m13 2-9 12h7l-1 8 10-13h-7Z"/>',
    voice: '<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3m-4 0h8"/>',
    settings: '<path d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z"/><path d="m10 2-1 3-3 1-3-1-2 4 2 2v3l-2 2 2 4 3-1 3 1 1 3h4l1-3 3-1 3 1 2-4-2-2v-3l2-2-2-4-3 1-3-1-1-3Z"/>',
    bell: '<path d="M18 8a6 6 0 0 0-12 0c0 8-3 8-3 10h18c0-2-3-2-3-10M9 21h6"/>',
    link: '<path d="m10 13 4-4M8 15l-2 2a4 4 0 0 1-6-6l4-4a4 4 0 0 1 6 0m4 2 2-2a4 4 0 0 1 6 6l-4 4a4 4 0 0 1-6 0"/>',
    image: '<rect x="2" y="3" width="20" height="18" rx="3"/><circle cx="8" cy="9" r="2"/><path d="m3 18 6-6 4 4 3-3 6 5"/>',
    home: '<path d="m2 11 10-9 10 9M5 9v12h14V9M10 21v-7h4v7"/>',
    book: '<path d="M12 5c-3-3-7-3-10-1v15c3-2 7-2 10 1 3-3 7-3 10-1V4c-3-2-7-2-10 1Zm0 0v15"/>',
    thermo: '<path d="M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0Z"/><circle cx="11.5" cy="17.5" r="1.5"/>',
    compass: '<circle cx="12" cy="12" r="9"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>'
  };

  function icon(name, size = 24) {
    name = Object.hasOwn(paths, name) ? name : 'cube';
    size = Math.max(12, Math.min(256, Number(size) || 24));
    return `<svg class="g-icon g-${name}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.cube}</svg>`;
  }

  function weatherMood(code, day = true, hour = null) {
    const c = Number(code);
    if (Number.isFinite(c) && (c >= 95 || (c >= 63 && c <= 67) || c === 82)) return 'storm';
    if (!day) return 'night';
    if (hour != null && hour >= 16 && hour <= 19) return 'evening';
    if (Number.isFinite(c) && ((c >= 51 && c <= 62) || (c >= 80 && c <= 81))) return 'storm';
    return 'day';
  }

  /* Clean optical linear weather glyphs (zero 2008 cartoon gradients) */
  function weather(code, day = true, size = 24) {
    const c = Number(code);
    const name = !day ? 'moon'
      : c >= 95 ? 'bolt'
      : (c >= 71 && c <= 77) || c === 85 || c === 86 ? 'snow'
      : (c >= 51 && c <= 67) || (c >= 80 && c <= 82) ? 'rain'
      : c <= 1 ? 'sun'
      : 'cloud';
    return icon(name, size);
  }

  /* Algirdas Jasaitis (25236836) Sweeping Luminous Celestial Orbital Arc SVG */
  function celestialArc(progress = 0.62, mood = 'day') {
    const t = Math.max(0.12, Math.min(0.88, Number(progress) || 0.58));
    const x = (1 - t) * (1 - t) * 44 + 2 * (1 - t) * t * 240 + t * t * 436;
    const y = (1 - t) * (1 - t) * 144 + 2 * (1 - t) * t * (-10) + t * t * 144;
    const idArc = uid('ca'), idOrb = uid('co'), idBlur = uid('cb');
    const isNight = mood === 'night';
    const isEvening = mood === 'evening';
    const orbCore = isNight ? '#FFFFFF' : isEvening ? '#FFF8E6' : '#FFE875';
    const orbGlow = isNight ? '#DCE8FF' : isEvening ? '#FFB85C' : '#FFD448';
    return `<svg class="s1-orbital-svg" viewBox="0 0 480 140" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="${idArc}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#FFFFFF" stop-opacity="${isNight ? '0.52' : '0.78'}"/>
          <stop offset="72%" stop-color="#FFFFFF" stop-opacity="0.18"/>
          <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
        </linearGradient>
        <radialGradient id="${idOrb}" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="${orbCore}" stop-opacity="1"/>
          <stop offset="30%" stop-color="${orbGlow}" stop-opacity="0.76"/>
          <stop offset="68%" stop-color="${orbGlow}" stop-opacity="0.20"/>
          <stop offset="100%" stop-color="${orbGlow}" stop-opacity="0"/>
        </radialGradient>
        <filter id="${idBlur}" x="-20%" y="-40%" width="140%" height="180%">
          <feGaussianBlur stdDeviation="3"/>
        </filter>
      </defs>
      <path d="M44 144 Q240 -10 436 144" fill="none" stroke="url(#${idArc})" stroke-width="11" stroke-linecap="round" filter="url(#${idBlur})" opacity="0.65"/>
      <path d="M44 144 Q240 -10 436 144" fill="none" stroke="url(#${idArc})" stroke-width="9" stroke-linecap="round"/>
      <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="34" fill="url(#${idOrb})"/>
      <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="10.5" fill="${orbCore}"/>
    </svg>`;
  }

  function waveBars(count = 9) {
    const hs = [8, 16, 11, 18, 13, 7, 16, 12, 17, 9, 14];
    return `<span class="s1-wave-bars" aria-hidden="true">${Array.from({length: count}, (_, i) => `<i style="height:${hs[i % hs.length]}px;animation-delay:${((i % 5) * 0.14).toFixed(2)}s"></i>`).join('')}</span>`;
  }

  function smoothPath(pts) {
    if (!pts.length) return '';
    if (pts.length === 1) return `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
    let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
      d += ` C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)} ${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)},${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)} ${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)},${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
    }
    return d;
  }

  function sparkline(values, opts = {}) {
    const v = (values || []).filter(n => n !== null && n !== undefined && n !== '').map(Number).filter(Number.isFinite);
    if (!v.length) return '<p class="g-chart-empty">暂无趋势数据</p>';
    const width = opts.width || 470, height = opts.height || 100;
    const padX = opts.padX ?? 14, padTop = opts.padTop ?? 16, padBot = opts.padBot ?? 16;
    const title = String(opts.title || '温度趋势').replace(/[&<>"']/g, '');
    const unit = String(opts.unit || '°').replace(/[&<>"']/g, '');
    const min = Math.min(...v), max = Math.max(...v), range = Math.max(1, max - min);
    const stepX = (width - padX * 2) / Math.max(1, v.length - 1);
    const pts = v.map((n, i) => [padX + i * stepX, height - padBot - ((n - min) / range) * (height - padTop - padBot)]);
    const strokeD = smoothPath(pts);
    const areaD = `${strokeD} L${pts[pts.length - 1][0].toFixed(1)} ${(height - 4).toFixed(1)} L${pts[0][0].toFixed(1)} ${(height - 4).toFixed(1)} Z`;
    const idFill = uid('sf');
    const activeIdx = Math.max(0, Math.min(pts.length - 1, opts.activeIndex ?? 0));
    const ax = pts[activeIdx][0].toFixed(1), ay = pts[activeIdx][1].toFixed(1);
    return `<svg class="g-chart g-sparkline" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" role="img" aria-label="${title}，最低${min}${unit}，最高${max}${unit}">
      <defs>
        <linearGradient id="${idFill}" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.28"/>
          <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <path class="chart-grid" d="M${padX} ${(height * 0.5).toFixed(1)}H${width - padX}" stroke="rgba(255,255,255,.14)" stroke-dasharray="3 6"/>
      <path d="${areaD}" fill="url(#${idFill})"/>
      <path pathLength="1" class="chart-line" d="${strokeD}" fill="none" stroke="rgba(255,255,255,0.92)" stroke-width="${opts.strokeWidth || 2.5}" stroke-linecap="round"/>
      <circle cx="${ax}" cy="${ay}" r="7.5" fill="#FFFFFF" opacity="0.24"/>
      <circle cx="${ax}" cy="${ay}" r="4" fill="#FFFFFF"/>
    </svg>`;
  }

  function chart(values, width = 470, height = 130, title = '温度趋势', unit = '度') {
    return sparkline(values, {width, height, title, unit});
  }

  function ring(value, label = '', size = 100) {
    const p = Math.min(1, Math.max(0, Number(value) || 0));
    return `<span class="g-ring" style="width:${size}px;height:${size}px"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="42" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="5.5"/><circle class="ring-value" cx="50" cy="50" r="42" fill="none" stroke="#FFFFFF" stroke-width="5.5" stroke-linecap="round" stroke-dasharray="${(p * 264).toFixed(1)} 264" transform="rotate(-90 50 50)"/></svg><b>${label || Math.round(p * 100) + '%'}</b></span>`;
  }

  function dial(progress, valueHtml, sublabel = '', size = 112) {
    const p = Math.min(1, Math.max(0, Number(progress) || 0));
    const r = 42, circ = 2 * Math.PI * r;
    const ang = (p * 360 - 90) * Math.PI / 180;
    const kx = (52 + r * Math.cos(ang)).toFixed(1), ky = (52 + r * Math.sin(ang)).toFixed(1);
    return `<span class="g-dial" style="width:${size}px;height:${size}px"><svg viewBox="0 0 104 104" aria-hidden="true"><circle cx="52" cy="52" r="${r}" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="5.5"/><circle class="dial-arc" data-dial-arc cx="52" cy="52" r="${r}" fill="none" stroke="#FFFFFF" stroke-width="5.5" stroke-linecap="round" stroke-dasharray="${(p * circ).toFixed(1)} ${circ.toFixed(1)}" transform="rotate(-90 52 52)"/><circle class="dial-knob" data-dial-knob cx="${kx}" cy="${ky}" r="4.5" fill="#FFFFFF"/></svg><span class="g-dial-center">${valueHtml}${sublabel ? `<small>${sublabel}</small>` : ''}</span></span>`;
  }

  const digits = {'0': ['111', '101', '101', '101', '111'], '1': ['010', '110', '010', '010', '111'], '2': ['111', '001', '111', '100', '111'], '3': ['111', '001', '111', '001', '111'], '4': ['101', '101', '111', '001', '001'], '5': ['111', '100', '111', '001', '111'], '6': ['111', '100', '111', '101', '111'], '7': ['111', '001', '010', '010', '010'], '8': ['111', '101', '111', '101', '111'], '9': ['111', '101', '111', '001', '111'], ':': ['0', '1', '0', '1', '0']};
  function dotTime(time) {
    const chars = String(time).replace(/[^0-9:]/g, '').slice(0, 5);
    let x = 0, circles = '';
    for (const c of chars) {
      const pattern = digits[c];
      if (!pattern) continue;
      for (let r = 0; r < 5; r++)
        for (let col = 0; col < pattern[r].length; col++)
          circles += `<circle cx="${x + col * 8 + 4}" cy="${r * 8 + 4}" r="2.6" opacity="${pattern[r][col] === '1' ? 1 : .09}"/>`;
      x += (c === ':' ? 2 : 4) * 8;
    }
    return `<svg class="g-dot-clock" viewBox="0 0 ${x} 40" role="img" aria-label="${chars}" fill="currentColor">${circles}</svg>`;
  }

  function element(e) {
    const escape = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
    if (e.type === 'icon') return '<span class="design-icon-fill">' + icon(e.icon || 'sun', Math.min(Number(e.w) || 80, Number(e.h) || 80)) + '</span>';
    if (e.type === 'chart') return chart(String(e.chartValues || '').split(',').map(v => v.trim()).filter(Boolean).map(Number), Math.max(120, Number(e.w) || 470), Math.max(70, Number(e.h) || 130), '数值趋势', '');
    if (e.type === 'image') {
      const src = String(e.imageSrc || '');
      if (!/^https:\/\//.test(src) && !/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(src))
        return '<span class="design-image-empty">' + icon('image', 48) + '<small>选择一张图片</small></span>';
      return '<img src="' + escape(src) + '" alt="' + escape(e.text || '图片') + '" referrerpolicy="no-referrer" style="width:100%;height:100%;object-fit:' + (e.imageFit === 'contain' ? 'contain' : 'cover') + ';pointer-events:none">';
    }
    return escape(e.text);
  }

  root.GlassGraphics = {icon, weather, weatherMood, celestialArc, waveBars, sparkline, chart, ring, dial, dotTime, element};
})(globalThis);
