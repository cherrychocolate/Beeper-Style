/* Google Android XR (Glimmer) style App Launcher: 2 horizontal rows (800x600) or 3 vertical columns (600x800). */
(function () {
  const icons = {
    weather: 'weather.svg', reddit: 'reddit.png', youtube: 'youtube-mark.svg', bilibili: 'bilibili.svg'
  };
  const glyphs = {calendar: 'calendar', news: 'news', video: 'play', external: 'link', custom: 'grid'};
  const labels = {weather: '天气', calendar: '课表', news: '新闻', reddit: 'Reddit', youtube: 'GlassTube'};
  const previews = [
    ['地图', 'pin'], ['相册', 'image'], ['时钟', 'clock'],
    ['音乐', 'play'], ['备忘', 'book'], ['录音', 'voice'], ['待办', 'check'],
    ['智能家居', 'home'], ['提醒', 'bell'], ['快捷指令', 'bolt'],
    ['文件', 'cube'], ['连接', 'link'], ['工具', 'grid'], ['航班', 'arrow'],
    ['联系人', 'voice'], ['发现', 'sun'], ['睡眠', 'moon'], ['实时雨况', 'rain']
  ];

  function isLandscape() {
    const {width, height} = osDisplaySize();
    return width > height;
  }

  function catalog() {
    const installed = osInstalled();
    const calendars = installed.filter(app => app.release.snapshot.template === 'calendar');
    const calendar = calendars.find(app => app.release.snapshot.runtimeConfig?.calendarMode === 'live') || calendars[0];
    let apps = installed.filter(app => app.release.snapshot.template !== 'calendar' || app === calendar);
    const preferred = apps.find(app => app.id === osData.settings.quickLaunchServiceId) ||
      apps.find(app => app.release.snapshot.template === 'weather') || apps[0];
    if (preferred) {
      apps = [preferred, ...apps.filter(app => app !== preferred)];
    }
    const real = apps.map(({id, release}) => {
      const doc = release.snapshot;
      const youtube = doc.nodes?.some(node => node.atomId === 'C_YOUTUBE_SEARCH');
      const template = youtube ? 'youtube' : doc.template;
      const kind = Object.hasOwn(icons, template) || Object.hasOwn(glyphs, template) ? template : 'custom';
      const shortName = release.name.split(' · ')[0].trim().split(/\s+/).slice(0, 2).join(' ');
      return {id, kind, glyph: glyphs[kind], name: labels[kind] || (release.mode === 'prototype' ? '原型' : shortName)};
    });
    for (const entry of window.LegoHandoffs?.entries || []) {
      real.push({...entry, glyph: icons[entry.id] ? undefined : entry.glyph, kind: entry.id, systemPage: entry.id});
    }
    if (!window.LegoDisplay?.samples()) return real;
    const result = real.slice(0, 20);
    const examples = previews.slice(0, 20 - result.length).map(([name, glyph], i) => ({
      id: 'preview-app-' + i, name, glyph, kind: 'sample-' + (i % 5), preview: true
    }));
    return [...result, ...examples];
  }

  function appButton(app, index) {
    const mark = app.glyph
      ? GlassGraphics.icon(app.glyph, 46)
      : `<img src="/app-icons/${icons[app.kind]}" alt="" decoding="async">`;
    const destination = app.systemPage ? `data-page="${esc(app.systemPage)}"` : `data-launch="${esc(app.id)}"`;
    return `<button class="os-app-orb orb-${esc(app.kind)}" ${destination} data-grid-index="${index}" aria-label="${esc(app.name)}"
      ${app.preview ? 'data-preview-app' : ''} ${index === 0 ? 'data-focus-default data-centered' : ''}>
      <span class="os-app-disc">
        <span class="os-app-orb-icon">${mark}</span>
      </span>
      <span class="os-app-label">${esc(app.name)}</span>
    </button>`;
  }

  function center(button, {animate = true} = {}) {
    const field = button.closest('.os-app-launcher');
    if (!field) return;
    field.querySelectorAll('.os-app-orb[data-centered]').forEach(el => {
      if (el !== button) el.removeAttribute('data-centered');
    });
    button.setAttribute('data-centered', '');
    const scroller = field.querySelector('.os-app-grid-xr');
    if (!scroller) return;
    const landscape = isLandscape();
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    button.scrollIntoView({
      behavior: animate && !reduced ? 'smooth' : 'auto',
      block: landscape ? 'nearest' : 'nearest',
      inline: landscape ? 'center' : 'nearest'
    });
  }

  function next(items, id, direction) {
    const orbs = items.filter(item => item.el.matches('.os-app-orb'));
    const current = orbs.find(item => item.id === id);
    if (!current) return orbs[0]?.id || null;
    const idx = Number(current.el.dataset.gridIndex);
    const count = orbs.length;
    let targetIdx = -1;
    if (isLandscape()) {
      // 800x600: 2 horizontal rows, column-major (col 0 = [0,1], col 1 = [2,3], ...)
      if (direction === 'up') targetIdx = idx % 2 === 1 ? idx - 1 : -1;
      else if (direction === 'down') targetIdx = idx % 2 === 0 && idx + 1 < count ? idx + 1 : -1;
      else if (direction === 'left') targetIdx = idx - 2 >= 0 ? idx - 2 : -1;
      else if (direction === 'right') targetIdx = idx + 2 < count ? idx + 2 : (idx % 2 === 1 && idx + 1 < count ? idx + 1 : -1);
    } else {
      // 600x800: 3 vertical columns, row-major (row 0 = [0,1,2], row 1 = [3,4,5], ...)
      if (direction === 'left') targetIdx = idx % 3 > 0 ? idx - 1 : -1;
      else if (direction === 'right') targetIdx = idx % 3 < 2 && idx + 1 < count ? idx + 1 : -1;
      else if (direction === 'up') targetIdx = idx - 3 >= 0 ? idx - 3 : -1;
      else if (direction === 'down') targetIdx = idx + 3 < count ? idx + 3 : -1;
    }
    if (targetIdx < 0 || targetIdx >= count) return null;
    return orbs.find(item => Number(item.el.dataset.gridIndex) === targetIdx)?.id || null;
  }

  osCenter = function () {
    const apps = catalog();
    if (!apps.length) return '<p class="os-app-launcher-empty">暂无已安装应用</p>';
    const landscape = isLandscape();
    return `<section class="os-app-launcher" data-layout="${landscape ? 'landscape' : 'portrait'}" aria-label="应用列表">
      <div class="os-app-grid-xr" role="group" aria-label="应用入口">
        ${apps.map((app, index) => appButton(app, index)).join('')}
      </div>
    </section>`;
  };

  const click = osClick;
  osClick = function (event) {
    const preview = event.target.closest('[data-preview-app]');
    if (preview) {
      modal(esc(preview.getAttribute('aria-label')), '<p>示例入口</p>');
      return;
    }
    return click(event);
  };

  window.LegoAppLauncher = {center, next};
})();
