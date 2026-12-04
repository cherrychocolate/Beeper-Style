/* Lego OS Style 01: Atmosphere Optical Weather App (Diana Larussa 27774887 + Algirdas 25236836) */
(function () {
  const renderApp = osApp;
  const G = GlassGraphics;
  const conditions = {
    0: '晴朗', 1: '大部晴朗', 2: '多云', 3: '阴', 45: '薄雾', 48: '雾凇',
    51: '毛毛雨', 53: '细雨', 55: '强毛毛雨', 56: '冻雨', 57: '强冻雨',
    61: '小雨', 63: '中雨', 65: '大雨', 66: '冻雨', 67: '强冻雨',
    71: '小雪', 73: '中雪', 75: '大雪', 77: '雪粒',
    80: '阵雨', 81: '阵雨', 82: '强阵雨', 85: '阵雪', 86: '强阵雪',
    95: '雷暴', 96: '雷暴伴冰雹', 99: '强雷暴伴冰雹'
  };
  const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  const roundDeg = v => v == null ? '—' : `${esc(Math.round(Number(v)))}°`;
  const percent = v => v == null ? '—' : `${esc(Math.round(Number(v)))}%`;
  const condition = v => conditions[v] || '多云';

  function dayName(iso, idx) {
    if (idx === 0) return '今天';
    if (idx === 1) return '明天';
    const d = new Date(iso + 'T12:00:00');
    return Number.isNaN(d.getTime()) ? iso.slice(5).replace('-', '/') : WEEKDAYS[d.getDay()];
  }

  function parseMinutes(iso) {
    if (!iso || typeof iso !== 'string') return null;
    const m = iso.match(/T(\d{2}):(\d{2})/);
    return m ? Number(m[1]) * 60 + Number(m[2]) : null;
  }

  function solarProgress(currentIso, sunriseIso, sunsetIso, isDay) {
    const sr = parseMinutes(sunriseIso), ss = parseMinutes(sunsetIso), now = parseMinutes(currentIso);
    if (sr != null && ss != null && ss > sr && now != null) {
      if (now >= sr && now <= ss) return Math.max(0.14, Math.min(0.86, (now - sr) / (ss - sr)));
      return now < sr ? 0.22 : 0.78;
    }
    return isDay ? 0.58 : 0.34;
  }

  function hourlySlice(weather, limit = 24) {
    const h = weather?.hourly || {};
    const nowKey = (weather?.current?.time || '').slice(0, 13) + ':00';
    return (h.time || [])
      .map((time, index) => ({
        time, index,
        temp: h.temperature_2m?.[index],
        code: h.weather_code?.[index],
        isDay: h.is_day?.[index] !== 0,
        rain: h.precipitation_probability?.[index] ?? 0
      }))
      .filter(item => item.time >= nowKey)
      .slice(0, limit);
  }

  function dailyRowsHtml(weather, limit = 7) {
    const d = weather?.daily || {};
    const times = (d.time || []).slice(0, limit);
    if (!times.length) return '<p>暂无预报</p>';
    const lows = times.map((_, i) => Number(d.temperature_2m_min?.[i])).filter(Number.isFinite);
    const highs = times.map((_, i) => Number(d.temperature_2m_max?.[i])).filter(Number.isFinite);
    const minAll = lows.length ? Math.min(...lows) : 0;
    const maxAll = highs.length ? Math.max(...highs) : 30;
    const span = Math.max(1, maxAll - minAll);
    const curTemp = Number(weather?.current?.temperature_2m);
    return times.map((t, i) => {
      const lo = Number(d.temperature_2m_min?.[i]), hi = Number(d.temperature_2m_max?.[i]);
      const rain = Math.round(Number(d.precipitation_probability_max?.[i]) || 0);
      const left = Math.max(0, Math.min(88, ((lo - minAll) / span) * 100));
      const width = Math.max(10, Math.min(100 - left, ((hi - lo) / span) * 100));
      const dot = i === 0 && Number.isFinite(curTemp)
        ? `<i class="s1-range-dot" style="left:${Math.max(4, Math.min(96, ((curTemp - minAll) / span) * 100)).toFixed(1)}%"></i>`
        : '';
      return `<li class="s1-day-row${i === 0 ? ' is-today' : ''}">
        <span class="s1-day-name">${esc(dayName(t, i))}</span>
        <span class="s1-day-ico">${G.weather(d.weather_code?.[i], true, 20)}</span>
        <span class="s1-day-rain">${rain >= 15 ? `${rain}%` : ''}</span>
        <span class="s1-temp-lo">${roundDeg(lo)}</span>
        <span class="s1-thermal-track"><span class="s1-thermal-fill" style="left:${left.toFixed(1)}%;width:${width.toFixed(1)}%"></span>${dot}</span>
        <b class="s1-temp-hi">${roundDeg(hi)}</b>
      </li>`;
    }).join('');
  }

  function hourlyRowsHtml(weather) {
    const items = hourlySlice(weather, 24);
    if (!items.length) return '<p>暂无小时预报</p>';
    return items.map((x, idx) => `<li class="s1-hour-row${idx === 0 ? ' is-now' : ''}">
      <time datetime="${esc(x.time)}">${idx === 0 ? '现在' : esc(x.time.slice(11, 16))}</time>
      <span class="s1-day-ico">${G.weather(x.code, x.isDay, 20)}</span>
      <span class="s1-hour-cond">${esc(condition(x.code))}</span>
      <span class="s1-day-rain">${x.rain >= 10 ? `${Math.round(x.rain)}%` : ''}</span>
      <b class="s1-temp-hi">${roundDeg(x.temp)}</b>
    </li>`).join('');
  }

  function forecast(weather, hourly) {
    const title = hourly ? '24 小时预报' : '七天预报';
    const items = hourly ? hourlySlice(weather, 24) : [];
    const chartBlock = hourly && items.length
      ? `<div class="s1-glass-card s1-chart-pad">${G.sparkline(items.map(x => x.temp), {width: 500, height: 100, activeIndex: 0})}</div>`
      : '';
    const content = hourly ? hourlyRowsHtml(weather) : dailyRowsHtml(weather, 7);
    const cityLabel = weather.location?.name || '城市';
    return `<section class="weather-app weather-forecast" tabindex="0" data-focus-scroll="weather-${hourly ? 'hourly' : 'daily'}" data-focus-default aria-label="${title}">
      <header class="w-topbar">
        <div>
          <small class="w-sub-kicker">${esc(cityLabel)} · ${hourly ? 'HOURLY' : '7-DAY'}</small>
          <h1>${title}</h1>
        </div>
        <button data-action="route" data-arg="today" class="w-pill-btn">‹ ${esc(cityLabel)}</button>
      </header>
      ${chartBlock}
      <div class="s1-glass-card">
        <ul class="weather-forecast-list">${content}</ul>
      </div>
    </section>`;
  }

  function applyCity(serviceId, loc) {
    const i = osInstance(serviceId);
    if (!i) return;
    i.doc.runtimeConfig = {...(i.doc.runtimeConfig || {}), lat: loc.lat, lon: loc.lon, locationName: loc.name, weatherMode: 'live'};
    osData.userdata[serviceId] = {...(osData.userdata[serviceId] || {}), weatherLocation: {lat: loc.lat, lon: loc.lon, name: loc.name}};
    persistOS();
    void osRun(serviceId);
  }

  function openCityPicker(serviceId) {
    const i = osInstance(serviceId);
    const currentCity = i?.doc.runtimeConfig?.locationName || '深圳';
    modal('切换天气城市', `<p>当前城市：${esc(currentCity)}</p>
      <div class="weather-city-chips">
        ${[['深圳', 22.5431, 114.0579], ['北京', 39.9042, 116.4074], ['上海', 31.2304, 121.4737], ['杭州', 30.2741, 120.1551], ['广州', 23.1291, 113.2644], ['东京', 35.6762, 139.6503]].map(([n, la, lo]) => `<button type="button" data-quick-city="${esc(n)}" data-lat="${la}" data-lon="${lo}">${n}</button>`).join('')}
      </div>
      <form id="os-weather-city-form"><label>搜索城市<input name="city" placeholder="输入中文或英文城市名" autocomplete="off"></label><div class="w-city-form-btns"><button type="submit">搜索</button><button type="button" id="os-weather-geo">定位当前位置</button></div></form>
      <div id="os-weather-city-results" role="status"></div>`);
    const dlg = $('#modal');
    dlg.querySelectorAll('[data-quick-city]').forEach(b => b.onclick = () => {
      closeModal();
      applyCity(serviceId, {name: b.dataset.quickCity, lat: Number(b.dataset.lat), lon: Number(b.dataset.lon)});
    });
    dlg.querySelector('#os-weather-geo').onclick = () => {
      const out = dlg.querySelector('#os-weather-city-results');
      if (!navigator.geolocation) { out.textContent = '当前浏览器不支持定位，请直接搜索或选择城市。'; return; }
      out.textContent = '正在获取位置…';
      navigator.geolocation.getCurrentPosition(pos => {
        closeModal();
        applyCity(serviceId, {name: '当前位置', lat: pos.coords.latitude, lon: pos.coords.longitude});
      }, err => { out.textContent = '定位未成功：' + err.message; }, {enableHighAccuracy: false, timeout: 10000});
    };
    dlg.querySelector('#os-weather-city-form').onsubmit = async ev => {
      ev.preventDefault();
      const q = ev.target.elements.city.value.trim();
      const out = dlg.querySelector('#os-weather-city-results');
      if (q.length < 2) { out.textContent = '请输入至少 2 个字符'; return; }
      out.textContent = '正在搜索…';
      try {
        const r = await api('cities', {name: q});
        const list = r.results || [];
        out.innerHTML = list.map((c, idx) => `<button type="button" data-city-idx="${idx}" style="display:block;margin:8px 0">${esc([c.name, c.admin1, c.country].filter(Boolean).join(' · '))}</button>`).join('') || '未找到匹配城市';
        out.querySelectorAll('[data-city-idx]').forEach(btn => btn.onclick = () => {
          const picked = list[Number(btn.dataset.cityIdx)];
          closeModal();
          applyCity(serviceId, {name: picked.name, lat: picked.latitude, lon: picked.longitude});
        });
        window.LegoGamepad?.refreshFocus(true);
      } catch (e) { out.textContent = e.message; }
    };
    window.LegoGamepad?.refreshFocus(true);
  }

  const baseInstance = osInstance;
  osInstance = function (id) {
    const i = baseInstance(id);
    if (i && i.doc.template === 'weather' && !i.s.weatherLocRestored) {
      i.s.weatherLocRestored = true;
      const saved = osData?.userdata?.[id]?.weatherLocation;
      if (saved && saved.lat != null && saved.lon != null) {
        i.doc.runtimeConfig = {...(i.doc.runtimeConfig || {}), lat: saved.lat, lon: saved.lon, locationName: saved.name, weatherMode: 'live'};
      }
    }
    return i;
  };

  osApp = function () {
    const i = osInstance(osActive);
    if (i?.doc.template !== 'weather' || i.release.mode === 'prototype' || i.s.status !== 'ready') return renderApp();
    const {weather: w, route, lastRefreshError, updatedAt, refreshing} = i.s;
    const c = w?.current;
    if (!c) return renderApp();
    if (route === 'weather-hourly' || route === 'weather-daily') return forecast(w, route === 'weather-hourly');

    const daily = w.daily || {};
    const hr = Number((c.time || '').slice(11, 13));
    const mood = G.weatherMood(c.weather_code, !!c.is_day, Number.isFinite(hr) ? hr : null);
    const city = esc(w.location?.name || i.doc.runtimeConfig?.locationName || '天气');
    const obsTime = esc(c.time?.slice(11, 16) || '');
    const obsDate = esc(c.time?.slice(5, 10).replace('-', '月') + '日');
    const hItems = hourlySlice(w, 12);
    const hStrip = hItems.filter((_, idx) => idx % 2 === 0).slice(0, 6);
    const hiToday = daily.temperature_2m_max?.[0];
    const loToday = daily.temperature_2m_min?.[0];
    const rainToday = daily.precipitation_probability_max?.[0];
    const alertText = mood === 'storm' ? `${condition(c.weather_code)}提醒 · 降水概率 ${percent(rainToday)}` : '';
    const sunProg = solarProgress(c.time, daily.sunrise?.[0], daily.sunset?.[0], !!c.is_day);
    const moodLabel = mood === 'evening' ? 'Evening' : mood === 'night' ? 'Night' : mood === 'storm' ? 'Storm' : 'Day';

    return `<section class="weather-app weather-summary" data-weather-mood="${mood}">
      <header class="w-topbar">
        <button class="w-pill-btn w-city-btn" data-weather-city="${esc(osActive)}" data-focus-default aria-label="切换城市，当前 ${city}">
          <span class="w-city-dot" aria-hidden="true"></span>${city} <span aria-hidden="true">▾</span>
        </button>
        <div class="w-top-actions">
          <button class="w-pill-btn is-icon" data-action="refresh" aria-label="刷新天气" ${refreshing ? 'disabled' : ''}>↻</button>
        </div>
      </header>

      <!-- Diana Larussa 27774887 Full-Bleed Atmospheric Sky Hero -->
      <div class="s1-weather-hero s1-sky" data-mood="${mood}">
        ${mood !== 'night' ? '<div class="s1-cloud-mist"></div>' : ''}
        <div class="s1-hero-head">
          <div>
            <h1>${city}</h1>
            <small class="s1-hero-sub">${esc(condition(c.weather_code))}</small>
          </div>
          <div class="s1-hero-time">${obsTime}<br>${obsDate}</div>
        </div>
        <div class="s1-hero-temp-row">
          <strong class="s1-hero-temp">${roundDeg(c.temperature_2m).replace('°', '')}<sup>°C</sup></strong>
          ${mood === 'storm' ? `<span class="s1-bolt-mark">${G.icon('bolt', 44)}</span>` : ''}
        </div>
        ${alertText
          ? `<div class="s1-storm-pill">${esc(alertText)}</div>`
          : `<div class="s1-hero-foot"><span>体感 ${roundDeg(c.apparent_temperature)}</span><span>最高 ${roundDeg(hiToday)} · 最低 ${roundDeg(loToday)}</span></div>`}
      </div>

      <!-- Algirdas 25236836 Framed Celestial Sun/Moon Orbital Card -->
      <div class="s1-orbital-bezel">
        <div class="s1-orbital-inner s1-sky" data-mood="${mood}">
          ${G.celestialArc(sunProg, mood)}
          <div class="s1-orbital-head">
            <div>
              <strong>${moodLabel} · 日照轨迹</strong>
              <small>日出 ${esc(daily.sunrise?.[0]?.slice(11, 16) || '—')} — 日落 ${esc(daily.sunset?.[0]?.slice(11, 16) || '—')}</small>
            </div>
            <span class="s1-orbital-meta">湿度 ${percent(c.relative_humidity_2m)}</span>
          </div>
        </div>
      </div>

      <!-- Luminous Frosted Hourly Trend -->
      <button class="s1-glass-card s1-interactive" data-action="route" data-arg="weather-hourly" aria-label="查看 24 小时预报">
        <div class="s1-card-head">
          <span>逐小时预报</span>
          <span class="s1-more">24 小时 ›</span>
        </div>
        <div class="s1-hourly-strip">
          ${hStrip.map((h, idx) => `<div class="s1-h-slot${idx === 0 ? ' is-now' : ''}">
            <small>${idx === 0 ? '现在' : esc(h.time.slice(11, 16))}</small>
            ${G.weather(h.code, h.isDay, 20)}
            <b>${roundDeg(h.temp)}</b>
          </div>`).join('')}
        </div>
      </button>

      <!-- Quiet Frosted Telemetry Grid -->
      <div class="s1-metrics-grid">
        <div class="s1-glass-card s1-metric"><small>体感温度</small><strong>${roundDeg(c.apparent_temperature)}</strong></div>
        <div class="s1-glass-card s1-metric"><small>相对湿度</small><strong>${percent(c.relative_humidity_2m)}</strong></div>
        <div class="s1-glass-card s1-metric"><small>风速</small><strong>${c.wind_speed_10m == null ? '—' : esc(c.wind_speed_10m)} <small>km/h</small></strong></div>
        <div class="s1-glass-card s1-metric"><small>紫外线</small><strong>${esc(daily.uv_index_max?.[0] ?? '—')}</strong></div>
      </div>

      <!-- 7-Day Thermal Range List -->
      <button class="s1-glass-card s1-interactive" data-action="route" data-arg="weather-daily" aria-label="查看七天预报">
        <div class="s1-card-head">
          <span>未来七日预报</span>
          <span class="s1-more">详情 ›</span>
        </div>
        <ul class="s1-daily-list">${dailyRowsHtml(w, 7)}</ul>
      </button>

      ${lastRefreshError ? `<small role="status">刷新失败${updatedAt ? ' · 上次更新 ' + esc(new Date(updatedAt).toLocaleTimeString('zh-CN', {hour: '2-digit', minute: '2-digit'})) : ''}</small>` : ''}
    </section>`;
  };

  const baseClick = osClick;
  osClick = async function (e) {
    const cityBtn = e.target.closest('[data-weather-city]');
    if (cityBtn) { openCityPicker(cityBtn.dataset.weatherCity); return; }
    return baseClick(e);
  };
  window.LegoWeather = {applyCity, openCityPicker};
})();
