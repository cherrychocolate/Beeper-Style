/* Spatial Bento Widget Board: auto-hydrates live services & orchestrates rich optical cards. */
(function () {
  const autoHydrated = new Set();
  const available = () => osInstalled().map(({id}) => ({id, i: osInstance(id)})).filter(({i}) => i && ServiceRuntime.surfaces(i.doc).widget && i.release.mode !== 'prototype');
  const labels = {tasks: '待办', forecast: '未来天气', hourly: '小时预报'};
  const label = (i, w) => labels[w.kind] || (i.doc.template === 'calendar' ? (w.size === 'large' ? '今日日程' : '下一项日程') : i.doc.template === 'weather' ? '当前天气' : i.doc.name);
  const hasPin = (id, w) => !Array.isArray(osData.settings.dashboardWidgetPins?.[id]) || osData.settings.dashboardWidgetPins[id].includes(w.id);
  const isSessionPinned = id => osData.settings.dashboardSessionPins?.[id] !== false;
  const attr = (id, name) => `data-focus-id="${esc(id)}" aria-label="${esc(name)}"`;
  const isWideWidget = (i, w) => w.size === 'large' || (i.doc.template === 'weather' && ['hourly', 'forecast'].includes(w.kind));

  function hydrateBoard() {
    for (const {id, i} of available()) {
      if (autoHydrated.has(id) || i.s.status !== 'idle') continue;
      const cfg = i.doc.runtimeConfig || {};
      if (i.doc.template === 'weather' && cfg.weatherMode !== 'mock' && (cfg.lat == null || cfg.lon == null)) continue;
      if (i.doc.template === 'calendar' && cfg.calendarMode === 'live' && !cfg.calendarId) continue;
      autoHydrated.add(id);
      setTimeout(() => {
        const cur = osInstance(id);
        if (osData && cur && cur.s.status === 'idle') void osRun(id);
      }, 20);
    }
  }

  function instanceCard(id, i, w) {
    const key = `widget:${id}:${w.id}`, name = label(i, w);
    if (i.s.status === 'ready') {
      const tpl = document.createElement('template');
      tpl.innerHTML = ServiceSurfaces.widget(i.doc, i.s, w);
      const el = tpl.content.firstElementChild;
      el.dataset.focusId = key;
      el.setAttribute('aria-label', name);
      el.querySelectorAll('button').forEach(b => {
        const dot = document.createElement('span');
        dot.className = 'board-task-dot';
        dot.setAttribute('aria-hidden', 'true');
        b.replaceWith(dot);
      });
      if (w.kind === 'schedule' && w.size === 'large' && i.doc.template === 'calendar') el.classList.add('board-agenda');
      return `<div class="board-slot" data-owner="${esc(id)}">${el.outerHTML}</div>`;
    }
    const tplIcon = i.doc.template === 'weather' ? 'sun' : i.doc.template === 'calendar' ? 'calendar' : i.doc.template === 'video' ? 'play' : ['news', 'reddit'].includes(i.doc.template) ? 'news' : 'cube';
    const running = i.s.status === 'running';
    return `<div class="board-slot"><button class="board-pending${running ? ' is-loading' : ''}" data-launch="${esc(id)}" ${attr(key, name)}><span class="wb-pending-head">${GlassGraphics.icon(tplIcon, 24)}<span class="wb-pill">${running ? '实时同步中…' : i.s.status === 'failed' ? '点击重试' : '准备同步'}</span></span><strong>${esc(name)}</strong><span class="wb-shimmer-bars" aria-hidden="true"><i></i><i></i></span></button></div>`;
  }

  function sessionCards() {
    const t = document.createElement('template');
    t.innerHTML = (window.LegoSessionSurfaces?.boardCard() || '') + (window.LegoBudget?.boardCards() || '');
    return [...t.content.children].map(el => {
      const id = el.dataset.budgetId ? 'budget:' + el.dataset.budgetId : 'pomodoro';
      el.removeAttribute('data-focus-default');
      el.dataset.focusId = 'widget:' + id;
      return {id, name: el.querySelector('span,strong')?.textContent || '旅行预算', html: `<div class="board-slot">${el.outerHTML}</div>`};
    });
  }

  function widgetPriority(i, w) {
    if (i.doc.template === 'weather' && !['forecast', 'hourly'].includes(w.kind)) return 0;
    if (i.doc.template === 'calendar' && w.kind === 'schedule' && w.size !== 'large') return 1;
    if (i.doc.template === 'weather' && w.kind === 'hourly') return 0;
    if (i.doc.template === 'calendar' && w.kind === 'schedule' && w.size === 'large') return 1;
    if (i.doc.template === 'weather' && w.kind === 'forecast') return 2;
    if (['news', 'reddit'].includes(i.doc.template)) return 3;
    if (i.doc.template === 'video') return 4;
    return 5;
  }

  function rows() {
    const compact = [], wide = [];
    for (const {id, i} of available()) {
      for (const w of ServiceSurfaces.widgets(i.s.widgets)) {
        if (!hasPin(id, w)) continue;
        const entry = {html: instanceCard(id, i, w), priority: widgetPriority(i, w), template: i.doc.template, kind: w.kind};
        (isWideWidget(i, w) ? wide : compact).push(entry);
      }
    }
    compact.push(...sessionCards().filter(s => isSessionPinned(s.id)).map(s => ({...s, priority: 2, template: 'session', kind: s.id})));
    compact.sort((a, b) => a.priority - b.priority);
    wide.sort((a, b) => a.priority - b.priority);

    const {width, height} = osDisplaySize();
    const landscape = width > height;
    const result = [];

    if (landscape) {
      // 800x600 true Bento Grid: 1+2 weather panorama, 3-col compact squircles, 2-col wide pairs (zero stretched pancakes)
      if (compact.length && wide.length) {
        result.push({cards: [compact.shift(), wide.shift()], cls: 'is-bento-1-2'});
      }
      while (compact.length >= 3) {
        result.push({cards: compact.splice(0, 3), cls: 'is-triple'});
      }
      while (compact.length === 1 && wide.length >= 1) {
        result.push({cards: [wide.shift(), compact.shift()], cls: 'is-bento-2-1'});
      }
      while (compact.length >= 2) {
        result.push({cards: compact.splice(0, 2), cls: 'is-pair'});
      }
      if (compact.length === 1) {
        result.push({cards: compact.splice(0, 1), cls: 'is-triple'});
      }
      while (wide.length >= 2) {
        result.push({cards: wide.splice(0, 2), cls: 'is-wide-pair'});
      }
      while (wide.length) {
        result.push({cards: [wide.shift()], cls: 'is-wide'});
      }
      return result;
    }

    // 600x800 portrait: balanced 2-col compact + 1-col wide
    const pair = () => result.push({cards: compact.splice(0, 2), cls: ''});
    while (compact.length || wide.length) {
      if (compact.length) pair();
      if (wide.length) result.push({cards: [wide.shift()], cls: 'is-wide'});
    }
    return result;
  }

  osDashboard = function () {
    hydrateBoard();
    const count = osVisibleNotifications().filter(n => !n.read).length;
    const lanes = rows();
    if (lanes[0]) lanes[0].cards[0].html = lanes[0].cards[0].html.replace('data-focus-id=', 'data-focus-default data-focus-id=');
    return `<section class="board-content lego-widget-board" aria-label="看板"><header class="board-head"><div class="board-title-stack"><small class="board-overline">SPATIAL WIDGETS</small><h1>看板</h1></div><div class="board-head-actions"><button data-board-refresh ${attr('board:refresh', '刷新全部看板')}>↻</button><button data-page="notifications" ${attr('board:notifications', `通知，${count}条未读`)}>通知${count ? ' · ' + Math.min(count, 99) : ''}</button><button data-manage-widgets ${attr('board:edit', '编辑看板')}>编辑</button></div></header>${lanes.length ? `<div class="board-deck">${lanes.map(({cards, cls}) => `<div class="board-row${cls ? ' ' + cls : ''}">${cards.map(c => c.html).join('')}</div>`).join('')}</div>` : '<div class="board-empty">还没有固定的看板</div>'}</section>`;
  };

  function editor() {
    const groups = available().map(({id, i}) => ({name: i.doc.name, items: ServiceSurfaces.widgets(i.s.widgets).map(w => ({service: id, id: w.id, name: label(i, w), size: isWideWidget(i, w) ? 'large' : w.size, checked: hasPin(id, w)}))}));
    const sessions = sessionCards();
    if (sessions.length) groups.push({name: '会话', items: sessions.map(s => ({...s, checked: isSessionPinned(s.id)}))});
    modal('编辑看板', `<div class="board-editor">${groups.filter(g => g.items.length).map(g => `<section><h3>${esc(g.name)}</h3>${g.items.map(x => `<button type="button" data-board-pin="${esc(x.id)}" data-board-service="${esc(x.service || '')}" ${attr(`pin:${x.service || 'session'}:${x.id}`, x.name)} aria-pressed="${x.checked}"><span>${esc(x.name)}</span><small>${x.size === 'large' ? '整行' : '半行'}</small><b aria-hidden="true">${x.checked ? '✓' : '＋'}</b></button>`).join('')}</section>`).join('')}</div>`, '<button id="widget-pins-save">完成</button>');
    const dialog = $('#modal');
    dialog.querySelectorAll('[data-board-pin]').forEach(b => b.onclick = () => {
      const on = b.getAttribute('aria-pressed') !== 'true';
      b.setAttribute('aria-pressed', String(on));
      b.querySelector('b').textContent = on ? '✓' : '＋';
    });
    dialog.querySelector('#widget-pins-save').onclick = async () => {
      const oldPins = osData.settings.dashboardWidgetPins, oldSession = osData.settings.dashboardSessionPins, pins = {...oldPins}, sp = {...oldSession};
      const buttons = [...dialog.querySelectorAll('[data-board-pin]')];
      for (const b of buttons) if (b.dataset.boardService) pins[b.dataset.boardService] = [];
      for (const b of buttons) {
        const {boardPin: id, boardService: service} = b.dataset, on = b.getAttribute('aria-pressed') === 'true';
        if (service) { if (on) pins[service].push(id); } else sp[id] = on;
      }
      osData.settings.dashboardWidgetPins = pins;
      osData.settings.dashboardSessionPins = sp;
      try { await persistOS(); closeModal(); renderOS(); } catch (e) { osData.settings.dashboardWidgetPins = oldPins; osData.settings.dashboardSessionPins = oldSession; toast('未能保存看板，请重试'); }
    };
    LegoGamepad.refreshFocus(true);
  }

  const click = osClick;
  osClick = async function (e) {
    if (e.target.closest('.lego-widget-board [data-manage-widgets]')) { editor(); return; }
    if (e.target.closest('.lego-widget-board [data-board-refresh]')) {
      for (const {id, i} of available()) {
        if (i.s.status !== 'running') void osRun(id);
      }
      toast('正在同步所有空间看板…');
      return;
    }
    return click(e);
  };

  function move(item, list, direction) {
    const board = item?.el.closest('.lego-widget-board');
    if (!board) return null;
    const rows = [board.querySelector('.board-head'), ...board.querySelectorAll('.board-row')];
    const r = rows.findIndex(e => e?.contains(item.el));
    if (r < 0) return null;
    const inRow = i => list.filter(x => rows[i]?.contains(x.el));
    if (direction === 'left' || direction === 'right') {
      const line = inRow(r);
      return {target: line[line.indexOf(item) + (direction === 'left' ? -1 : 1)]};
    }
    for (let i = r + (direction === 'up' ? -1 : 1); i >= 0 && i < rows.length; i += direction === 'up' ? -1 : 1) {
      const candidates = inRow(i);
      if (candidates.length) return {target: candidates.sort((a, b) => Math.abs(a.x - item.x) - Math.abs(b.x - item.x))[0]};
    }
    return {};
  }

  window.LegoWidgetBoard = {move, hydrateBoard};
})();
