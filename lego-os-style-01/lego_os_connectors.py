"""Local OS service connectors exposed to the user's paired Muse assistant.

Every connector executes against the local Lego OS database and read-only public
adapters, returning structured facts for Muse plus optional UI actions for Kai.
"""
from datetime import datetime, timedelta, timezone
import json
import re
import time
import uuid

import bilibili_connector
import installed_skills
import os_backend
import service_connectors
import session_runtime
import youtube_connector

SHANGHAI = timezone(timedelta(hours=8))

WMO_ZH = {
    0: '晴', 1: '大部晴朗', 2: '多云', 3: '阴', 45: '雾', 48: '雾凇',
    51: '小毛毛雨', 53: '毛毛雨', 55: '强毛毛雨', 56: '冻毛毛雨', 57: '强冻毛毛雨',
    61: '小雨', 63: '中雨', 65: '大雨', 66: '冻雨', 67: '强冻雨',
    71: '小雪', 73: '中雪', 75: '大雪', 77: '雪粒',
    80: '阵雨', 81: '阵雨', 82: '强阵雨', 85: '阵雪', 86: '强阵雪',
    95: '雷暴', 96: '雷暴伴冰雹', 99: '强雷暴伴冰雹',
}

TOOL_LABELS = {
    'lego.list_services': '读取本地服务列表',
    'lego.get_context': '读取设备上下文与使用记录',
    'lego.query_datasource': '查询本地数据源',
    'lego.get_weather': '查询实时天气',
    'lego.get_news': '获取实时新闻',
    'lego.read_news': '阅读新闻正文',
    'lego.search_videos': '搜索视频',
    'lego.play_video': '播放视频',
    'lego.youtube_status': '读取观看进度',
    'lego.get_calendar': '读取本地日程',
    'lego.pomodoro': '操作番茄时钟',
    'lego.draft_pomodoro': '创建番茄时钟草稿',
    'lego.read_pomodoro': '查询番茄时钟',
    'lego.budget': '管理旅行预算',
    'lego.os_control': '控制本地 OS',
    'lego.reply': '回复 Kai',
}

# Gadget link.register command specs (keep concise to stay well under 256 KiB).
GADGET_COMMANDS = {
    'lego.reply': {
        'description': 'Display your answer in Lego OS Kai HUD. Call this after tool use or alongside your spoken reply.',
        'required': {
            'request_id': {'type': 'string', 'description': 'ID provided in the Kai turn'},
            'text': {'type': 'string', 'description': 'Concise answer text for the glasses display'},
        },
        'optional': {},
    },
    'lego.list_services': {
        'description': 'List installed Lego OS local services (weather, news, GlassTube/YouTube, Bilibili, calendar, travel budget, pomodoro).',
        'required': {'request_id': {'type': 'string', 'description': 'ID in the Kai turn'}},
        'optional': {},
    },
    'lego.get_context': {
        'description': 'Read live Lego OS context, recent user activity/usage history, active screen/app, installed data sources, last watched video, weather location, budgets, pomodoro, and notifications.',
        'required': {'request_id': {'type': 'string', 'description': 'ID in the Kai turn'}},
        'optional': {
            'show_ui': {'type': 'boolean', 'description': 'Show a compact Style 01 context/datasource summary card in Kai (default false)'},
        },
    },
    'lego.query_datasource': {
        'description': 'Query any local Lego OS service data source (calendar/feishu, weather, news, youtube, bilibili, pomodoro, budget, notifications, or installed service ID/name) and optionally present a compact A2UI card.',
        'required': {
            'request_id': {'type': 'string', 'description': 'ID in the Kai turn'},
            'source': {'type': 'string', 'description': 'Data source key or service name: calendar, weather, news, youtube, bilibili, pomodoro, budget, notifications, or serviceId'},
        },
        'optional': {
            'query': {'type': 'string', 'description': 'Optional search keyword or city name'},
            'date': {'type': 'string', 'description': 'Optional YYYY-MM-DD date (for calendar)'},
            'channel': {'type': 'string', 'description': 'Optional news channel (all, ithome, bbc_zh, hn, verge, bbc_tech)'},
            'limit': {'type': 'integer', 'description': 'Max records (1-12, default 6)'},
            'show_ui': {'type': 'boolean', 'description': 'Show Style 01 A2UI result card in Kai (default true)'},
        },
    },
    'lego.get_weather': {
        'description': 'Get real-time weather and 7-day forecast via Open-Meteo for the configured city or any specified city, and display it in Lego OS.',
        'required': {'request_id': {'type': 'string', 'description': 'ID in the Kai turn'}},
        'optional': {
            'city': {'type': 'string', 'description': 'City name, e.g. 深圳, 北京, 上海, Tokyo. Omit for current configured city.'},
            'set_default': {'type': 'boolean', 'description': 'Set this city as the default weather location on Lego OS'},
            'show_ui': {'type': 'boolean', 'description': 'Show weather card in Kai HUD (default true)'},
        },
    },
    'lego.get_news': {
        'description': 'Fetch live news headlines from IT之家, BBC中文, Hacker News, The Verge, or BBC Tech, and show clickable headlines in Kai.',
        'required': {'request_id': {'type': 'string', 'description': 'ID in the Kai turn'}},
        'optional': {
            'channel': {'type': 'string', 'description': 'One of: all, ithome, bbc_zh, hn, verge, bbc_tech'},
            'query': {'type': 'string', 'description': 'Optional keyword filter'},
            'limit': {'type': 'integer', 'description': 'Number of items (1-12, default 6)'},
        },
    },
    'lego.read_news': {
        'description': 'Read full article body and comments for a news item returned by lego.get_news.',
        'required': {
            'request_id': {'type': 'string', 'description': 'ID in the Kai turn'},
            'id': {'type': 'string', 'description': 'News item id from lego.get_news'},
        },
        'optional': {
            'url': {'type': 'string', 'description': 'Article HTTPS URL from lego.get_news'},
        },
    },
    'lego.search_videos': {
        'description': 'Search live videos on YouTube (GlassTube) or Bilibili and show selectable video cards in Kai.',
        'required': {
            'request_id': {'type': 'string', 'description': 'ID in the Kai turn'},
            'query': {'type': 'string', 'description': 'Search query'},
        },
        'optional': {
            'platform': {'type': 'string', 'description': 'youtube (default) or bilibili'},
            'ranking': {'type': 'string', 'description': 'relevance (default) or recent_popular'},
            'limit': {'type': 'integer', 'description': '1-10 (default 6)'},
        },
    },
    'lego.play_video': {
        'description': 'Open Lego OS video player and immediately play a YouTube video (11-char ID) or Bilibili video (BV ID).',
        'required': {
            'request_id': {'type': 'string', 'description': 'ID in the Kai turn'},
            'platform': {'type': 'string', 'description': 'youtube or bilibili'},
            'video_id': {'type': 'string', 'description': 'YouTube 11-char videoId or Bilibili BVid'},
        },
        'optional': {
            'title': {'type': 'string', 'description': 'Video title'},
        },
    },
    'lego.youtube_status': {
        'description': 'Read the last watched GlassTube/YouTube video and resume position on Lego OS.',
        'required': {'request_id': {'type': 'string', 'description': 'ID in the Kai turn'}},
        'optional': {},
    },
    'lego.get_calendar': {
        'description': 'Read local Lego OS schedule, courses, and pending homework/exam tasks.',
        'required': {'request_id': {'type': 'string', 'description': 'ID in the Kai turn'}},
        'optional': {
            'date': {'type': 'string', 'description': 'YYYY-MM-DD (defaults to today)'},
            'show_ui': {'type': 'boolean', 'description': 'Present calendar card in Kai (default true)'},
        },
    },
    'lego.pomodoro': {
        'description': 'Create a Pomodoro draft or read/start/pause/reset the local Lego OS Pomodoro timer.',
        'required': {
            'request_id': {'type': 'string', 'description': 'ID in the Kai turn'},
            'action': {'type': 'string', 'description': 'One of: draft, status, start, pause, reset'},
        },
        'optional': {
            'minutes': {'type': 'integer', 'description': 'Duration 1-180 minutes (for draft)'},
            'title': {'type': 'string', 'description': 'Timer title (for draft)'},
        },
    },
    'lego.draft_pomodoro': {
        'description': 'Prepare a local Pomodoro draft for on-screen confirmation.',
        'required': {
            'request_id': {'type': 'string', 'description': 'ID in the Kai turn'},
            'minutes': {'type': 'integer', 'description': 'Duration, 1-180 minutes'},
        },
        'optional': {
            'title': {'type': 'string', 'description': 'Optional timer title'},
        },
    },
    'lego.read_pomodoro': {
        'description': 'Read the local Pomodoro countdown and phase.',
        'required': {'request_id': {'type': 'string', 'description': 'ID in the Kai turn'}},
        'optional': {},
    },
    'lego.budget': {
        'description': 'Manage local Lego OS travel budgets (list, get, create, add expense) and show the live budget card.',
        'required': {
            'request_id': {'type': 'string', 'description': 'ID in the Kai turn'},
            'action': {'type': 'string', 'description': 'One of: list, get, create, add'},
        },
        'optional': {
            'id': {'type': 'string', 'description': 'Budget session ID (omit to use most recent)'},
            'title': {'type': 'string', 'description': 'Trip or expense title'},
            'currency': {'type': 'string', 'description': 'CNY, USD, JPY, EUR, HKD, GBP'},
            'limit': {'type': 'number', 'description': 'Total budget amount (for create)'},
            'amount': {'type': 'number', 'description': 'Expense amount (for add)'},
        },
    },
    'lego.os_control': {
        'description': 'Navigate Lego OS pages or launch/present an installed local service (weather, news, youtube, bilibili, calendar, pomodoro, budget, chat, travel, shop).',
        'required': {
            'request_id': {'type': 'string', 'description': 'ID in the Kai turn'},
            'action': {'type': 'string', 'description': 'One of: navigate, open_service, present_service, open_handoff'},
            'target': {'type': 'string', 'description': 'Page name, template name (weather/news/youtube/bilibili/calendar/pomodoro/budget), handoff (chat/travel/shop), or serviceId'},
        },
        'optional': {
            'surface': {'type': 'string', 'description': 'widget or window (for present_service)'},
        },
    },
}

DEVICE_GUIDE = (
    'You are Kai, the primary voice assistant for Lego OS smart glasses running on this Mac. '
    'Always answer concisely in the user’s language (short natural spoken sentences suitable for glasses audio). '
    'Every local OS service is exposed to you as a real connector capability with live context and usage history: '
    'lego.get_context (current screen, recent usage history, installed data sources), '
    'lego.query_datasource (query any local data source: calendar/Feishu, weather, news, video, budget, pomodoro, notifications), '
    'lego.get_weather (live weather for any city), lego.get_news & lego.read_news (IT之家/BBC中文/Hacker News/The Verge), '
    'lego.search_videos & lego.play_video (YouTube/GlassTube and Bilibili), lego.youtube_status (resume progress), '
    'lego.get_calendar (local timetable + live Feishu schedule & tasks), lego.pomodoro / lego.draft_pomodoro / lego.read_pomodoro, '
    'lego.budget (travel budget ledger), lego.os_control (open apps/pages), and lego.list_services. '
    'Always leverage the live Device Context provided in each turn and use real tool calls for live data, schedule queries, datasource reads, or device actions—never invent weather, headlines, video IDs, usage history, or schedule items. '
    'When the user asks to play a video by topic, search first with lego.search_videos; if they ask to play a specific result immediately, also call lego.play_video. '
    'Always include the request_id supplied in the turn when calling any lego.* command.'
)


def _installed_services(connect):
    data = os_backend.state(connect)
    releases = {r['id']: r for r in data['releases']}
    out = []
    for ident, install in data['state'].get('installed', {}).items():
        r = releases.get(install.get('releaseId'))
        if not install.get('enabled') or not r or r.get('mode') == 'watchface':
            continue
        snap = r.get('snapshot', {})
        out.append({
            'id': ident,
            'name': r.get('name', ident),
            'template': snap.get('template') or 'custom',
            'runtimeConfig': snap.get('runtimeConfig') or {},
            'doc': snap,
        })
    return data['state'], out


def _find_service(services, target):
    t = str(target or '').strip().lower()
    alias = {'glasstube': 'video', 'youtube': 'video', '视频': 'video', '天气': 'weather', '新闻': 'news', '课表': 'calendar', '日程': 'calendar'}
    t_norm = alias.get(t, t)
    for s in services:
        if s['id'].lower() == t or s['template'].lower() == t_norm or t in s['name'].lower():
            return s
    return None


def _summarize_weather(raw):
    res = raw.get('result', {})
    cur = res.get('current', {})
    daily = res.get('daily', {})
    hourly = res.get('hourly', {})
    code = cur.get('weather_code')
    days = []
    for idx, d in enumerate((daily.get('time') or [])[:5]):
        dcode = (daily.get('weather_code') or [None] * 7)[idx]
        days.append({
            'date': d,
            'condition': WMO_ZH.get(dcode, '未知'),
            'minC': (daily.get('temperature_2m_min') or [None] * 7)[idx],
            'maxC': (daily.get('temperature_2m_max') or [None] * 7)[idx],
            'rainProbPct': (daily.get('precipitation_probability_max') or [None] * 7)[idx],
        })
    now_hour = str(cur.get('time') or '')[:13] + ':00'
    next_hours = []
    for idx, t in enumerate(hourly.get('time') or []):
        if t >= now_hour and len(next_hours) < 8:
            next_hours.append({
                'time': t[11:16],
                'tempC': (hourly.get('temperature_2m') or [])[idx] if idx < len(hourly.get('temperature_2m') or []) else None,
                'rainProbPct': (hourly.get('precipitation_probability') or [])[idx] if idx < len(hourly.get('precipitation_probability') or []) else None,
            })
    return {
        'location': raw.get('location', {}),
        'source': raw.get('source', 'Open-Meteo'),
        'current': {
            'time': cur.get('time'),
            'tempC': cur.get('temperature_2m'),
            'feelsLikeC': cur.get('apparent_temperature'),
            'condition': WMO_ZH.get(code, '未知'),
            'humidityPct': cur.get('relative_humidity_2m'),
            'windKmh': cur.get('wind_speed_10m'),
            'uvMax': (daily.get('uv_index_max') or [None])[0],
            'sunrise': (daily.get('sunrise') or [''])[0][-5:],
            'sunset': (daily.get('sunset') or [''])[0][-5:],
        },
        'nextHours': next_hours,
        'forecastDays': days,
    }


def _read_calendar_data(connect, date_str=None):
    state_doc, services = _installed_services(connect)
    svc = _find_service(services, 'calendar')
    today = str(date_str or datetime.now(SHANGHAI).strftime('%Y-%m-%d'))
    try:
        weekday = datetime.strptime(today, '%Y-%m-%d').weekday()
    except ValueError:
        today = datetime.now(SHANGHAI).strftime('%Y-%m-%d')
        weekday = datetime.now(SHANGHAI).weekday()
    if not svc:
        return {
            'serviceId': None, 'date': today, 'weekday': weekday + 1,
            'source': '未安装日程服务', 'todayCourses': [], 'allCoursesCount': 0, 'pendingTasks': [],
        }
    user = (state_doc.get('userdata') or {}).get(svc['id'], {})
    cfg = svc.get('runtimeConfig') or {}
    tt = user.get('timetable') or svc['doc'].get('timetable') or {}
    courses = tt.get('courses') or []
    tasks = tt.get('tasks') or []
    source_label = '本地课表与待办'
    today_courses = [
        {'title': c.get('title'), 'start': c.get('start'), 'end': c.get('end'), 'location': c.get('location', ''), 'status': 'normal'}
        for c in courses if c.get('day') == weekday
    ]
    if cfg.get('calendarMode') == 'live' and cfg.get('calendarId'):
        try:
            live = service_connectors.calendar({'calendarId': cfg['calendarId'], 'date': today})
            live_items = [
                {'title': x.get('title') or x.get('summary') or '日程', 'start': x.get('start') or x.get('time') or '', 'end': x.get('end') or '', 'location': x.get('location', ''), 'status': 'normal'}
                for x in (live.get('items') or []) if not x.get('date') or x.get('date') == today
            ]
            if live_items:
                today_courses = live_items
                source_label = live.get('source') or '飞书实时日历'
        except Exception:
            pass
    today_courses.sort(key=lambda x: str(x.get('start') or ''))
    pending_tasks = [
        {'title': t.get('title'), 'due': t.get('due'), 'kind': t.get('kind')}
        for t in tasks if not t.get('done')
    ]
    return {
        'serviceId': svc['id'],
        'date': today,
        'weekday': weekday + 1,
        'source': source_label,
        'todayCourses': today_courses,
        'allCoursesCount': len(courses),
        'pendingTasks': pending_tasks,
    }


def build_context_snapshot(server_mod, client_ctx=None):
    """Collect live OS state, installed data sources, and recent usage records."""
    connect = server_mod.connect
    state_doc, services = _installed_services(connect)
    pomo = installed_skills.registry.invoke(connect, {'skill': 'pomodoro', 'operation': 'status', 'args': {}}, actor='os')
    yt = installed_skills.registry.invoke(connect, {'skill': 'youtube', 'operation': 'status', 'args': {}}, actor='os')
    budgets = installed_skills.registry.invoke(connect, {'skill': 'travel-budget', 'operation': 'list', 'args': {}}, actor='os')
    cal = _read_calendar_data(connect)
    w_svc = _find_service(services, 'weather')
    saved_loc = (state_doc.get('userdata') or {}).get(w_svc['id'], {}).get('weatherLocation') if w_svc else None
    w_city = (saved_loc or {}).get('name') or (w_svc['runtimeConfig'].get('locationName') if w_svc else '深圳')
    notifs = [
        {'title': n.get('title', ''), 'body': n.get('body', '')[:120], 'read': bool(n.get('read'))}
        for n in (state_doc.get('notifications') or [])[:5]
    ]
    datasources = []
    for s in services:
        cfg = s.get('runtimeConfig') or {}
        ds_info = {'id': s['id'], 'name': s['name'], 'template': s['template']}
        if s['template'] == 'weather':
            ds_info['source'] = f'Open-Meteo ({w_city})'
        elif s['template'] == 'calendar':
            ds_info['source'] = '飞书实时日历' if cfg.get('calendarMode') == 'live' and cfg.get('calendarId') else '本地课表与待办'
        elif s['template'] == 'news':
            ds_info['source'] = 'IT之家 / BBC中文 / HN / The Verge / BBC Tech'
        elif s['template'] == 'video':
            ds_info['source'] = 'YouTube (GlassTube) / Bilibili'
        datasources.append(ds_info)
    snap = {
        'now': datetime.now(SHANGHAI).strftime('%Y-%m-%d %H:%M (%a)'),
        'weatherCity': w_city,
        'todayScheduleCount': len(cal['todayCourses']),
        'todaySchedulePreview': cal['todayCourses'][:4],
        'pendingTasksCount': len(cal['pendingTasks']),
        'pomodoro': pomo.get('timer'),
        'lastYouTubeVideo': yt.get('video'),
        'budgets': [
            {'id': b['id'], 'title': b['title'], 'currency': b['currency'], 'remaining': round(session_runtime.remaining(b) / 100, 2)}
            for b in (budgets.get('sessions') or [])[:4]
        ],
        'unreadNotifications': sum(1 for n in (state_doc.get('notifications') or []) if not n.get('read')),
        'recentNotifications': notifs,
        'datasources': datasources,
    }
    if isinstance(client_ctx, dict):
        snap['client'] = {
            'page': str(client_ctx.get('page') or '')[:40],
            'activeService': client_ctx.get('activeService'),
            'orientation': str(client_ctx.get('orientation') or '')[:20],
            'recentUsage': (client_ctx.get('recentUsage') or [])[:12],
            'recentNewsRead': (client_ctx.get('recentNewsRead') or [])[:5],
            'recentVideoQueries': (client_ctx.get('recentVideoQueries') or [])[:5],
        }
    return snap


def build_live_context_summary(server_mod, client_ctx=None):
    """Compact live context prompt block injected into each Muse turn."""
    try:
        snap = build_context_snapshot(server_mod, client_ctx)
    except Exception:
        return ''
    parts = [f"Time: {snap['now']}", f"WeatherCity: {snap['weatherCity']}"]
    cli = snap.get('client') or {}
    if cli.get('page'):
        active_name = (cli.get('activeService') or {}).get('name') if isinstance(cli.get('activeService'), dict) else ''
        parts.append(f"Screen: {cli['page']}" + (f" ({active_name})" if active_name else ''))
    parts.append(f"TodaySchedule: {snap['todayScheduleCount']} items, PendingTasks: {snap['pendingTasksCount']}")
    if snap.get('lastYouTubeVideo'):
        v = snap['lastYouTubeVideo']
        parts.append(f"LastVideo: {v.get('title', '')[:48]} @ {v.get('position', 0)}s")
    if snap.get('pomodoro'):
        t = snap['pomodoro']
        parts.append(f"Pomodoro: {t.get('title', '专注')} ({t.get('remaining', 0)}s left)")
    if snap.get('budgets'):
        b0 = snap['budgets'][0]
        parts.append(f"Budget: {b0['title']} remaining {b0['currency']} {b0['remaining']}")
    usage = cli.get('recentUsage') or []
    if usage:
        brief = ', '.join(
            f"{u.get('action', '')}:{u.get('target', '')}"[:36]
            for u in usage[-6:] if isinstance(u, dict)
        )
        if brief:
            parts.append(f"RecentUsage: [{brief}]")
    ds_list = ', '.join(f"{d['template']}={d.get('source', d['name'])}" for d in snap.get('datasources', [])[:6])
    if ds_list:
        parts.append(f"Connectors: {ds_list}")
    return '[Live Lego OS Context] ' + ' | '.join(parts)


def execute_tool(server_mod, command, params, client_ctx=None):
    """Execute a local OS connector command.

    Returns (payload_for_muse, ui_action_or_None).
    """
    connect = server_mod.connect
    params = params if isinstance(params, dict) else {}

    if command == 'lego.get_context':
        snap = build_context_snapshot(server_mod, client_ctx)
        ui = {'type': 'context_card', 'context': snap} if params.get('show_ui') is True else None
        return snap, ui

    if command == 'lego.query_datasource':
        src = str(params.get('source') or '').strip().lower()
        show_ui = params.get('show_ui', True) is not False
        if src in ('weather', '天气', 'open-meteo', 'starter-weather'):
            return execute_tool(server_mod, 'lego.get_weather', {'city': params.get('query', ''), 'show_ui': show_ui}, client_ctx)
        if src in ('calendar', '日程', '课表', 'feishu', '飞书', 'starter-calendar'):
            return execute_tool(server_mod, 'lego.get_calendar', {'date': params.get('date', ''), 'show_ui': show_ui}, client_ctx)
        if src in ('news', '新闻', 'ithome', 'bbc', 'hn', 'verge', 'starter-news'):
            ch = params.get('channel') or (src if src in service_connectors.NEWS_SOURCES else 'all')
            return execute_tool(server_mod, 'lego.get_news', {'channel': ch, 'query': params.get('query', ''), 'limit': params.get('limit', 6)}, client_ctx)
        if src in ('youtube', 'glasstube', 'bilibili', 'video', '视频', 'starter-video'):
            q = str(params.get('query') or '').strip()
            if q:
                plat = 'bilibili' if src == 'bilibili' else 'youtube'
                return execute_tool(server_mod, 'lego.search_videos', {'query': q, 'platform': plat, 'limit': params.get('limit', 6)}, client_ctx)
            return execute_tool(server_mod, 'lego.youtube_status', {}, client_ctx)
        if src in ('pomodoro', '番茄', '番茄时钟'):
            return execute_tool(server_mod, 'lego.read_pomodoro', {}, client_ctx)
        if src in ('budget', '预算', '旅行预算', 'travel-budget'):
            return execute_tool(server_mod, 'lego.budget', {'action': 'list'}, client_ctx)
        if src in ('notifications', '通知', '消息'):
            state_doc, _ = _installed_services(connect)
            items = [
                {'title': n.get('title', ''), 'body': n.get('body', ''), 'read': bool(n.get('read')), 'priority': n.get('priority', 'normal')}
                for n in (state_doc.get('notifications') or [])[:int(params.get('limit') or 6)]
            ]
            payload = {'source': '系统通知', 'count': len(items), 'items': items}
            ui = {'type': 'datasource_card', 'title': '系统通知数据源', 'subtitle': f'{len(items)} 条记录', 'items': [{'title': x['title'], 'meta': x['body'][:60]} for x in items]} if show_ui else None
            return payload, ui
        _, services = _installed_services(connect)
        svc = _find_service(services, src)
        if svc:
            if svc['template'] in ('weather', 'calendar', 'news', 'video'):
                return execute_tool(server_mod, 'lego.query_datasource', {**params, 'source': svc['template']}, client_ctx)
            payload = {'id': svc['id'], 'name': svc['name'], 'template': svc['template'], 'runtimeConfig': svc['runtimeConfig']}
            ui = {'type': 'datasource_card', 'title': svc['name'], 'subtitle': svc['template'], 'items': [{'title': k, 'meta': str(v)[:80]} for k, v in (svc['runtimeConfig'] or {}).items()][:6]} if show_ui else None
            return payload, ui
        snap = build_context_snapshot(server_mod, client_ctx)
        return {'availableSources': snap['datasources'], 'message': f'未找到数据源「{src}」，已返回可用本地数据源列表'}, None

    if command == 'lego.list_services':
        state_doc, services = _installed_services(connect)
        pomo = installed_skills.registry.invoke(connect, {'skill': 'pomodoro', 'operation': 'status', 'args': {}}, actor='os')
        yt = installed_skills.registry.invoke(connect, {'skill': 'youtube', 'operation': 'status', 'args': {}}, actor='os')
        budgets = installed_skills.registry.invoke(connect, {'skill': 'travel-budget', 'operation': 'list', 'args': {}}, actor='os')
        return {
            'installedServices': [{'id': s['id'], 'name': s['name'], 'template': s['template']} for s in services],
            'builtInApps': ['bilibili', 'pomodoro', 'budget', 'chat', 'travel', 'shop'],
            'pomodoro': pomo.get('timer'),
            'lastYouTubeVideo': yt.get('video'),
            'budgets': [{'id': b['id'], 'title': b['title'], 'currency': b['currency'], 'remaining': round(session_runtime.remaining(b) / 100, 2)} for b in budgets.get('sessions', [])],
        }, None

    if command == 'lego.get_weather':
        state_doc, services = _installed_services(connect)
        svc = _find_service(services, 'weather')
        city = str(params.get('city') or '').strip()
        if city:
            raw = service_connectors.weather_by_city(city)
        else:
            saved_loc = (state_doc.get('userdata') or {}).get(svc['id'], {}).get('weatherLocation') if svc else None
            cfg = svc['runtimeConfig'] if svc else {}
            lat = (saved_loc or {}).get('lat', cfg.get('lat', 22.5431))
            lon = (saved_loc or {}).get('lon', cfg.get('lon', 114.0579))
            loc_name = (saved_loc or {}).get('name', cfg.get('locationName', '深圳'))
            raw = service_connectors.weather({'lat': lat, 'lon': lon, 'locationName': loc_name})
        summary = _summarize_weather(raw)
        if params.get('set_default') and svc:
            loc = raw['location']
            with connect() as c:
                st, rev = os_backend.osstate(c)
                st.setdefault('userdata', {}).setdefault(svc['id'], {})['weatherLocation'] = {
                    'lat': loc['lat'], 'lon': loc['lon'], 'name': loc['name'],
                }
                os_backend.write_state(c, st, rev)
        ui = None
        if params.get('show_ui', True) is not False:
            ui = {
                'type': 'weather_card',
                'serviceId': svc['id'] if svc else None,
                'setDefault': bool(params.get('set_default')),
                'weather': summary,
                'raw': raw,
            }
        return summary, ui

    if command == 'lego.get_news':
        channel = str(params.get('channel') or 'all').strip().lower()
        if channel not in ('all', *service_connectors.NEWS_SOURCES):
            channel = 'all'
        query = str(params.get('query') or '').strip()
        try:
            limit = max(1, min(12, int(params.get('limit', 6))))
        except (ValueError, TypeError):
            limit = 6
        feed = service_connectors.news({'channel': channel, 'query': query, 'limit': limit})
        _, services = _installed_services(connect)
        svc = _find_service(services, 'news')
        compact_items = [{
            'id': x['id'],
            'title': x['title'],
            'source': x.get('sourceName') or x.get('subreddit', ''),
            'excerpt': (x.get('excerpt') or '')[:220],
            'url': x.get('url', ''),
            'score': x.get('score'),
            'comments': x.get('comments'),
        } for x in feed.get('items', [])]
        payload = {'source': feed.get('source'), 'channel': channel, 'count': len(compact_items), 'items': compact_items}
        ui = {'type': 'news_list', 'serviceId': svc['id'] if svc else None, 'feed': feed}
        return payload, ui

    if command == 'lego.read_news':
        ident = str(params.get('id') or '').strip()
        url = str(params.get('url') or '').strip()
        if not ident and not url:
            raise ValueError('请提供新闻 id 或 url')
        detail = service_connectors.news_detail({'id': ident, 'url': url})
        return {
            'id': detail.get('id'),
            'title': detail.get('title'),
            'body': (detail.get('body') or '')[:3000],
            'comments': detail.get('comments', [])[:8],
            'url': detail.get('url'),
        }, None

    if command == 'lego.search_videos':
        query = str(params.get('query') or '').strip()
        if not query:
            raise ValueError('请提供视频搜索词')
        platform = str(params.get('platform') or 'youtube').strip().lower()
        ranking = str(params.get('ranking') or 'relevance').strip().lower()
        if ranking not in ('relevance', 'recent_popular'):
            ranking = 'relevance'
        try:
            limit = max(1, min(10, int(params.get('limit', 6))))
        except (ValueError, TypeError):
            limit = 6
        _, services = _installed_services(connect)
        yt_svc = _find_service(services, 'video')
        if platform == 'bilibili':
            res = bilibili_connector.search_feed(query)
            items = [{
                'id': v['id'],
                'title': v['title'],
                'author': v.get('author', ''),
                'duration': v.get('duration', 0),
                'url': v.get('url', ''),
                'media': {'images': [v['cover']] if v.get('cover') else [], 'video': None},
                'sourcePlatform': 'bilibili',
            } for v in (res.get('items') or [])[:limit]]
            feed = {'type': 'content-feed', 'platform': 'bilibili', 'query': query, 'ranking': ranking, 'items': items, 'source': 'Bilibili 搜索', 'at': time.time()}
        else:
            platform = 'youtube'
            feed = youtube_connector.search_public(server_mod, {'query': query, 'ranking': ranking, 'maxResults': limit})
            items = feed.get('items', [])[:limit]
        payload = {
            'platform': platform,
            'query': query,
            'count': len(items),
            'items': [{'index': idx + 1, 'video_id': x['id'], 'title': x['title'], 'author': x.get('author', '')} for idx, x in enumerate(items)],
        }
        ui = {'type': 'video_list', 'platform': platform, 'serviceId': yt_svc['id'] if yt_svc else None, 'feed': feed}
        return payload, ui

    if command == 'lego.play_video':
        platform = str(params.get('platform') or '').strip().lower()
        vid = str(params.get('video_id') or '').strip()
        title = str(params.get('title') or '').strip()[:200]
        if not platform:
            platform = 'bilibili' if re.fullmatch(r'BV[A-Za-z0-9]{10}', vid) else 'youtube'
        if platform == 'bilibili':
            if not re.fullmatch(r'BV[A-Za-z0-9]{10}', vid):
                raise ValueError('无效的 Bilibili BV 号')
        elif platform == 'youtube':
            if not re.fullmatch(r'[\w-]{11}', vid, re.ASCII):
                raise ValueError('无效的 YouTube 视频 ID')
        else:
            raise ValueError('platform 仅支持 youtube 或 bilibili')
        _, services = _installed_services(connect)
        yt_svc = _find_service(services, 'video')
        ui = {'type': 'play_video', 'platform': platform, 'videoId': vid, 'title': title, 'serviceId': yt_svc['id'] if yt_svc else None}
        return {'playing': True, 'platform': platform, 'video_id': vid, 'title': title}, ui

    if command == 'lego.youtube_status':
        res = installed_skills.registry.invoke(connect, {'skill': 'youtube', 'operation': 'status', 'args': {}}, actor='os')
        ui = {'type': 'skill_surface', 'surface': res['surface']} if res.get('surface') else None
        return res, ui

    if command == 'lego.get_calendar':
        cal = _read_calendar_data(connect, params.get('date'))
        ui = None
        if params.get('show_ui', True) is not False:
            ui = {
                'type': 'calendar_card',
                'serviceId': cal['serviceId'],
                'calendar': cal,
            }
        return {
            'date': cal['date'],
            'weekday': cal['weekday'],
            'source': cal['source'],
            'todayCourses': cal['todayCourses'],
            'allCoursesCount': cal['allCoursesCount'],
            'pendingTasks': cal['pendingTasks'],
        }, ui

    if command in ('lego.draft_pomodoro', 'lego.read_pomodoro', 'lego.pomodoro'):
        if command == 'lego.draft_pomodoro':
            op = 'draft'
        elif command == 'lego.read_pomodoro':
            op = 'status'
        else:
            op = str(params.get('action') or 'status').strip().lower()
            if op not in ('draft', 'status', 'start', 'pause', 'reset'):
                raise ValueError('番茄时钟 action 仅支持 draft, status, start, pause, reset')
        args = {}
        if op == 'draft':
            args['minutes'] = int(params.get('minutes', 25))
            if params.get('title'):
                args['title'] = str(params['title'])
        res = installed_skills.registry.invoke(connect, {'skill': 'pomodoro', 'operation': op, 'args': args}, actor='os')
        ui = {'type': 'skill_surface', 'surface': res['surface']} if res.get('surface') else None
        return res, ui

    if command == 'lego.budget':
        op = str(params.get('action') or 'list').strip().lower()
        if op not in ('list', 'get', 'create', 'add'):
            raise ValueError('预算 action 仅支持 list, get, create, add')
        args = {}
        if op == 'create':
            args = {
                'operationId': str(uuid.uuid4()),
                'title': str(params.get('title') or '旅行预算'),
                'currency': str(params.get('currency') or 'CNY').upper(),
                'limit': params.get('limit', 3000),
            }
        elif op in ('get', 'add'):
            bid = params.get('id')
            if not bid:
                listed = installed_skills.registry.invoke(connect, {'skill': 'travel-budget', 'operation': 'list', 'args': {}}, actor='os')
                sessions = listed.get('sessions') or []
                if not sessions:
                    return {'sessions': [], 'message': '还没有旅行预算，请先创建'}, None
                bid = sessions[0]['id']
            cur = installed_skills.registry.invoke(connect, {'skill': 'travel-budget', 'operation': 'get', 'args': {'id': bid}}, actor='os')
            if op == 'get':
                ui = {'type': 'budget_card', 'session': cur}
                return {'id': cur['id'], 'title': cur['title'], 'currency': cur['currency'], 'limit': round(cur['limitMinor'] / 100, 2), 'remaining': round(session_runtime.remaining(cur) / 100, 2), 'entries': cur['entries']}, ui
            args = {
                'id': cur['id'],
                'revision': cur['revision'],
                'title': str(params.get('title') or '支出'),
                'amount': params.get('amount'),
                'via': 'kai',
            }
        res = installed_skills.registry.invoke(connect, {'skill': 'travel-budget', 'operation': op, 'args': args}, actor='os')
        if op == 'list':
            sessions = res.get('sessions') or []
            ui = {'type': 'budget_card', 'session': sessions[0]} if sessions else None
            return {'sessions': [{'id': b['id'], 'title': b['title'], 'currency': b['currency'], 'remaining': round(session_runtime.remaining(b) / 100, 2)} for b in sessions]}, ui
        ui = {'type': 'budget_card', 'session': res}
        return {'id': res['id'], 'title': res['title'], 'currency': res['currency'], 'limit': round(res['limitMinor'] / 100, 2), 'remaining': round(session_runtime.remaining(res) / 100, 2), 'entries': res['entries']}, ui

    if command == 'lego.os_control':
        action = str(params.get('action') or 'open_service').strip().lower()
        target = str(params.get('target') or '').strip()
        surface = str(params.get('surface') or 'window').strip().lower()
        _, services = _installed_services(connect)
        pages = {'home', 'center', 'dashboard', 'hub', 'quick', 'controls', 'notifications', 'tasks', 'settings', 'bilibili', 'pomodoro', 'budget'}
        handoffs = {'chat', 'travel', 'shop'}
        low = target.lower()
        if action == 'open_handoff' or low in handoffs:
            if low not in handoffs:
                raise ValueError('不支持的业务入口')
            return {'ok': True, 'opened': low}, {'type': 'present_entry', 'page': low, 'fields': params.get('fields') if isinstance(params.get('fields'), dict) else {}}
        if low in pages and action in ('navigate', 'open_service'):
            return {'ok': True, 'navigated': low}, {'type': 'navigate', 'page': low}
        svc = _find_service(services, target)
        if not svc:
            raise ValueError(f'未找到已安装的本地服务：{target}')
        if action == 'present_service':
            return {'ok': True, 'presented': svc['name'], 'serviceId': svc['id']}, {'type': 'present_service', 'serviceId': svc['id'], 'surface': 'widget' if surface == 'widget' else 'window'}
        return {'ok': True, 'opened': svc['name'], 'serviceId': svc['id']}, {'type': 'open_service', 'serviceId': svc['id']}

    raise ValueError(f'不支持的本地连接器指令：{command}')
