"""Full local OS bridge for the paired Muse Gadget macOS adapter.

Connects Lego OS (Kai) directly to the user's paired Muse over the official
encrypted Noise link, exposing local OS service connectors (weather, news,
YouTube/GlassTube, Bilibili, calendar, travel budget, pomodoro, OS navigation)
and end-to-end native voice conversation (WAV -> Muse -> streaming text + MP3).
"""
import asyncio
import base64
import hmac
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import re
import ssl
import threading
import time
import uuid

ROOT = Path(__file__).resolve().parent


def ensure_clean_ca_bundle():
    """Filter SDK-distrusted root CAs into a local bundle so macOS OpenSSL passes SDK TLS checks."""
    if os.environ.get('LEGO_MUSE_KEEP_SYSTEM_CA') == '1':
        return
    try:
        from musegadget import tls
    except ImportError:
        return
    if not tls.trust_store_problem():
        return
    paths = ssl.get_default_verify_paths()
    src = Path(paths.cafile) if paths.cafile else None
    if not src or not src.is_file():
        return
    out_dir = ROOT / '.runtime'
    out_dir.mkdir(parents=True, exist_ok=True)
    empty_dir = out_dir / 'muse-ca-empty'
    empty_dir.mkdir(exist_ok=True)
    bundle = out_dir / 'muse-ca-bundle.pem'
    raw = src.read_text(encoding='utf-8', errors='ignore')
    kept = []
    for block in re.findall(r'-----BEGIN CERTIFICATE-----[\s\S]*?-----END CERTIFICATE-----', raw):
        try:
            der = ssl.PEM_cert_to_DER_cert(block)
            if tls.distrusted_name(der):
                continue
            kept.append(block)
        except Exception:
            continue
    if kept:
        bundle.write_text('\n'.join(kept) + '\n', encoding='utf-8')
        os.environ['SSL_CERT_FILE'] = str(bundle)
        os.environ['SSL_CERT_DIR'] = str(empty_dir)


ensure_clean_ca_bundle()

from muse_mac import host
from muse_mac.commands import DisplayState
from lego_pa_mcp import local_token
import lego_os_connectors
import os_backend
import server as workbench_server

COMMANDS = lego_os_connectors.GADGET_COMMANDS
lock = threading.Lock()
current = None
pending = None
side_chat = str(uuid.uuid4())
seen_reply_ids = set()
bridge_state = {'deviceName': None, 'paired': False, 'mode': 'run'}


def _native_voice_enabled():
    return os.environ.get('LEGO_MUSE_NATIVE_VOICE', '1') != '0'


class Executor:
    def __init__(self, state):
        self.state = state

    def specs(self, **identity):
        return COMMANDS

    def run(self, command, params, timeout_ms=None):
        params = params if isinstance(params, dict) else {}
        if command == 'lego.reply':
            text = params.get('text')
            with lock:
                if (not pending or pending['id'] != params.get('request_id')
                        or not isinstance(text, str)
                        or not text.strip() or len(text) > 8000):
                    return {'ok': False, 'error': 'No matching pending Kai turn'}
                pending['text'] = text.strip()
                pending['partial'] = text.strip()
                pending['reply_called'] = True
                pending['done_at'] = time.monotonic()
                pending['done'].set()
            return {'ok': True}

        if command not in COMMANDS:
            return {'ok': False, 'error': 'Command not supported'}

        req_id = params.get('request_id')
        with lock:
            target = pending if (pending and (not req_id or pending['id'] == req_id)) else None
            if not target:
                return {'ok': False, 'error': 'No matching pending Kai turn'}
            if command in ('lego.draft_pomodoro',) and target.get('draft_created'):
                return {'ok': False, 'error': 'A draft already exists for this turn'}
            if command == 'lego.pomodoro' and str(params.get('action', '')).lower() == 'draft' and target.get('draft_created'):
                return {'ok': False, 'error': 'A draft already exists for this turn'}

        label = lego_os_connectors.TOOL_LABELS.get(command, command)
        clean_params = {k: v for k, v in params.items() if k != 'request_id'}
        with lock:
            target['tool_active'] = target.get('tool_active', 0) + 1
            target['last_tool_at'] = time.monotonic()
            target['events'].append({'state': 'tool', 'tool': command, 'label': label, 'status': 'running'})
            target['wake'].set()

        try:
            payload, ui_action = lego_os_connectors.execute_tool(
                workbench_server, command, clean_params, target.get('os_context')
            )
        except Exception as exc:
            with lock:
                target['tool_active'] = max(0, target.get('tool_active', 1) - 1)
                target['last_tool_at'] = time.monotonic()
                target['events'].append({'state': 'tool', 'tool': command, 'label': label, 'status': 'failed', 'error': str(exc)[:240]})
                target['wake'].set()
            return {'ok': False, 'error': str(exc)}

        with lock:
            target['tool_active'] = max(0, target.get('tool_active', 1) - 1)
            target['last_tool_at'] = time.monotonic()
            if command == 'lego.draft_pomodoro' or (command == 'lego.pomodoro' and str(clean_params.get('action', '')).lower() == 'draft'):
                target['draft_created'] = True
            target['skill_receipt'] = payload
            target['tools'].append({'tool': command, 'label': label, 'status': 'succeeded'})
            target['events'].append({'state': 'tool', 'tool': command, 'label': label, 'status': 'succeeded'})
            if ui_action:
                target['actions'].append(ui_action)
                target['events'].append({'state': 'ui', 'action': ui_action})
            target['wake'].set()
        return {'ok': True, 'payload': payload}


class ConnectedService(host.service.Service):
    def __init__(self, *args, **kwargs):
        kwargs.setdefault('model_id', 'lego-os-glasses')
        kwargs.setdefault('model_name', 'Lego OS Glasses')
        kwargs.setdefault('guide', lego_os_connectors.DEVICE_GUIDE)
        super().__init__(*args, **kwargs)

    async def run(self):
        global current
        with lock:
            current = (self, asyncio.get_running_loop())
        try:
            await super().run()
        except Exception as error:
            print('Muse service exception:', type(error).__name__, flush=True)
            raise
        finally:
            with lock:
                current = None


class DiagnosticSession(host.service.LinkSession):
    async def run(self, stop):
        try:
            outcome = await super().run(stop)
            print('Muse link outcome:', outcome.value, flush=True)
            return outcome
        except Exception as error:
            print('Muse link exception:', type(error).__name__, getattr(error, 'name', None) if isinstance(error, ImportError) else '', flush=True)
            raise

    def _handle(self, message):
        if message.get('id') == self._register_id and message.get('method') is None:
            print('Muse device registration:', 'rejected' if message.get('error') else 'accepted', flush=True)
        return super()._handle(message)


_ACK_FILLER_RE = re.compile(
    r'^(?:好的|好嘞|好[，,。！!]?|收到|明白|没问题|沒問題|嗯|行|OK|Okay|Sure|Got it)'
    r'[\s，,、。！!]*'
    r'(?:马上|馬上|这就|這就|我来|我來|现在|現在|正在|先|稍等|请稍等|請稍等|帮你|幫你|给你|給你|让我|讓我|去|查|看|搜|处理|處理|打开|打開|准备|準備|Let me|I\'ll|Checking|Hold on|One moment)',
    re.I,
)


def _is_ack_filler(text):
    s = (text or '').strip()
    if not s or len(s) > 48:
        return False
    return bool(_ACK_FILLER_RE.search(s)) or bool(re.search(
        r'(?:马上|馬上|这就|這就|稍等|处理一下|處理一下|帮你看一下|幫你看一下|帮你准备|幫你準備|查一下|搜一下|我去查|我去搜|let me check|one moment|checking now)[。！!~～.]*$',
        s, re.I,
    ))


async def deliver(service, request_id, text, wav=None, reset_session=False, os_context=None):
    global side_chat, seen_reply_ids
    session = service._current
    if not session or not session.registered_at:
        return False
    with lock:
        if reset_session:
            side_chat = str(uuid.uuid4())
            seen_reply_ids = set()
        chat_id = side_chat
        prior_ids = set(seen_reply_ids)

    ctx_block = lego_os_connectors.build_live_context_summary(workbench_server, os_context)
    instructions = (
        f'[Lego OS Kai turn request_id={request_id}] '
        'You are the primary voice assistant on Lego OS smart glasses. '
        'Use the registered lego.* connector commands for live device context (lego.get_context), '
        'querying any local datasource (lego.query_datasource), weather, news, YouTube/Bilibili video search or playback, '
        'calendar/Feishu schedule, travel budget, Pomodoro, and OS navigation (always pass this request_id). '
        'Respond naturally and concisely in the user’s language (preserve the audio language, do not translate it). '
        'After any tool calls complete, always reply with the actual data/results and also call lego.reply with the concise final answer.'
    )
    if ctx_block:
        instructions += '\n' + ctx_block
    if text and text.strip():
        instructions += '\nUser request: ' + text.strip()

    native_voice = _native_voice_enabled()
    if hasattr(session, 'subscribe_chat'):
        from musegadget.link_client import HttpStreamError, acknowledgement
        from musegadget.muse_turn import MuseTurn
        from musegadget.service import _ReplyReader, _wait_for_event, _follow

        loop = asyncio.get_running_loop()
        turn = MuseTurn(chat_id)
        reply_seen_at = {}

        class CaptureReader(_ReplyReader):
            def __init__(self, t):
                super().__init__(t)
                self.user_events = []

            def take(self, event):
                if wav and event.get('event') == 'message.user':
                    self.user_events.append(event)
                    self.user_events = self.user_events[-16:]
                super().take(event)
                self.record()

            def acknowledge(self, response, *, fresh):
                super().acknowledge(response, fresh=fresh)
                self.record()

            def record(self):
                now_m = time.monotonic()
                replies = [
                    r for r in self.turn.replies.values()
                    if r.message_id not in prior_ids and (r.text or r.streamed).strip()
                ]
                for r in replies:
                    reply_seen_at.setdefault(r.message_id, now_m)
                if replies:
                    latest_text = (replies[-1].text or replies[-1].streamed).strip()
                    with lock:
                        if pending and pending['id'] == request_id and not pending.get('reply_called'):
                            pending['partial'] = latest_text[:8000]
                            pending['wake'].set()
                for event in reversed(self.user_events):
                    p = event.get('payload', {})
                    if not isinstance(p, dict):
                        continue
                    msg_id = p.get('message_id') or event.get('message_id') or p.get('id')
                    if self.user_ids and msg_id not in self.user_ids:
                        continue
                    if p.get('display_text_ready') is False:
                        continue
                    value = p.get('audio_transcript') or p.get('voice_transcript') or p.get('transcript') or p.get('display_text') or p.get('text')
                    if isinstance(value, str) and value.strip() and value.strip() not in instructions and not value.startswith('[Lego OS Kai turn'):
                        with lock:
                            if pending and pending['id'] == request_id:
                                pending['transcript'] = value.strip()[:2000]
                                pending['wake'].set()
                        break

        reader = CaptureReader(turn)
        opened = asyncio.Event()
        follower = asyncio.ensure_future(_follow(session, chat_id, opened, reader))
        sending = None
        deadline = loop.time() + 44.0
        try:
            await _wait_for_event(opened, follower, max(1.0, min(10.0, deadline - loop.time())))
            fresh = False
            if not opened.is_set():
                failure = None if not follower.done() or follower.cancelled() else follower.exception()
                if chat_id and isinstance(failure, HttpStreamError) and failure.status == 404:
                    fresh = True
                else:
                    raise RuntimeError('Could not subscribe to Muse chat')

            async def send():
                if wav:
                    res = await session.send_voice(
                        wav, chat_id, message=instructions,
                        output_modality='voice' if native_voice else 'text',
                        device='mcu-wearable',
                    )
                else:
                    res = await session.send_chat(
                        instructions, session_id=chat_id,
                        output_modality='voice' if native_voice else 'text',
                        device='mcu-wearable',
                    )
                print('Muse send:', res.get('status'), 'voice' if wav else 'text', 'out=voice' if native_voice else 'out=text', flush=True)
                return res

            sending = asyncio.ensure_future(send())
            await asyncio.wait({sending}, timeout=max(0.0, deadline - loop.time()))
            if not sending.done():
                raise RuntimeError('Muse send timeout')
            receipt = sending.result()
            if not receipt.get('ok'):
                raise RuntimeError('Muse did not acknowledge this turn')
            reader.acknowledge(acknowledgement(receipt), fresh=fresh)
            if fresh:
                follower = asyncio.ensure_future(_follow(session, chat_id, opened, reader))

            while True:
                now_m = time.monotonic()
                remaining = deadline - loop.time()
                with lock:
                    target = pending if pending and pending['id'] == request_id else None
                    tool_active = target.get('tool_active', 0) if target else 0
                    tools_count = len(target['tools']) if target else 0
                    last_tool_at = target.get('last_tool_at', 0.0) if target else 0.0
                    reply_called = bool(target and target.get('reply_called'))
                    done_at = target.get('done_at', 0.0) if target else 0.0

                fresh_replies = [
                    r for r in turn.replies.values()
                    if r.message_id not in prior_ids and r.text.strip()
                ]
                post_tool_replies = [
                    r for r in fresh_replies
                    if reply_seen_at.get(r.message_id, 0.0) >= last_tool_at - 0.15
                ] if tools_count else []

                finished = False
                if follower.done() or remaining <= 0:
                    finished = True
                elif tool_active > 0 or turn.busy:
                    finished = False
                elif reply_called:
                    # Wait briefly for Muse's spoken post-tool message so we can fetch its native MP3!
                    if (post_tool_replies and post_tool_replies[-1].done) or (not tools_count and fresh_replies and fresh_replies[-1].done and not _is_ack_filler(fresh_replies[-1].text)):
                        finished = True
                    elif now_m - done_at >= 7.5:
                        finished = True
                elif tools_count > 0:
                    # Tools ran; wait for Muse's substantive post-tool reply (not the Stage-1 ack!).
                    if post_tool_replies and post_tool_replies[-1].done and (turn.task_finished or now_m - turn.last_activity >= 1.5):
                        finished = True
                    elif now_m - last_tool_at >= 14.0:
                        finished = True
                elif fresh_replies:
                    latest = fresh_replies[-1]
                    if len(fresh_replies) == 1 and _is_ack_filler(latest.text):
                        # Stage-1 ack filler ("好嘞，马上帮你看一下"); keep waiting for tool call or Stage-2 reply!
                        first_at = reply_seen_at.get(latest.message_id, now_m)
                        if turn.task_finished and now_m - first_at >= 6.0:
                            finished = True
                        elif now_m - first_at >= 14.0:
                            finished = True
                    elif latest.done and (turn.complete(now_m) or turn.settled(now_m)):
                        finished = True

                if finished:
                    break
                reader.changed.clear()
                await _wait_for_event(reader.changed, follower, min(max(0.1, remaining), 0.35))

            with lock:
                target = pending if pending and pending['id'] == request_id else None
                for r in turn.replies.values():
                    seen_reply_ids.add(r.message_id)

            fresh_replies = [r for r in turn.replies.values() if r.message_id not in prior_ids and r.text.strip()]
            post_tool_replies = [
                r for r in fresh_replies
                if target and target.get('last_tool_at', 0.0) and reply_seen_at.get(r.message_id, 0.0) >= target['last_tool_at'] - 0.15
            ]
            # Choose the best substantive reply (never prefer Stage-1 filler when a later reply exists).
            best_msg = (post_tool_replies[-1] if post_tool_replies
                        else next((r for r in reversed(fresh_replies) if not _is_ack_filler(r.text)),
                                  fresh_replies[-1] if fresh_replies else None))
            reply_text = best_msg.text.strip() if best_msg else ''
            print('Muse turn complete: replies=', len(fresh_replies), 'post_tool=', len(post_tool_replies),
                  'audio_msg=', bool(best_msg), 'tools=', len(target['tools']) if target else 0, flush=True)
            if target:
                with lock:
                    if target.get('reply_called') and target.get('text'):
                        final_text = target['text']
                    elif reply_text:
                        final_text = reply_text
                    else:
                        final_text = ''
                    if final_text:
                        target['text'] = final_text[:8000]
                        target['partial'] = final_text[:8000]
                        if not target['done'].is_set():
                            target['done_at'] = time.monotonic()
                            target['done'].set()
                        target['wake'].set()
                if native_voice and best_msg:
                    async def fetch_audio():
                        data = bytearray()
                        async for chunk in session.stream_tts(best_msg.message_id):
                            data.extend(chunk)
                            if len(data) > 2_000_000:
                                return
                        if data:
                            target['audio'] = base64.b64encode(data).decode('ascii')
                            print('Muse audio bytes:', len(data), flush=True)
                    try:
                        await asyncio.wait_for(fetch_audio(), 10)
                    except Exception as error:
                        print('Muse audio error:', type(error).__name__, getattr(error, 'status', None), flush=True)
                        target['audio_error'] = 'Muse 原声下载超时' if isinstance(error, TimeoutError) else f'Muse 原声下载失败（{type(error).__name__}）'
                    finally:
                        with lock:
                            target['audio_done'].set()
                            target['wake'].set()
                else:
                    with lock:
                        target['audio_done'].set()
                        target['wake'].set()
        finally:
            tasks = {t for t in (follower, sending) if t is not None and not t.done()}
            for t in tasks:
                t.cancel()
            if tasks:
                await asyncio.wait(tasks, timeout=2.0)
            with lock:
                if pending and pending['id'] == request_id:
                    pending['audio_done'].set()
                    pending['wake'].set()
    else:
        receipt = await session.send_chat(instructions, session_id=chat_id)
        with lock:
            if pending and pending['id'] == request_id:
                pending['audio_done'].set()
                pending['wake'].set()
        if not receipt.get('ok'):
            raise RuntimeError('Muse did not acknowledge this turn')
    return True


def _health_payload():
    with lock:
        target = current
    session = target[0]._current if target else None
    registered = bool(session and session.registered_at)
    muse_name = getattr(session, 'muse_name', None) if registered else None
    state_dir = Path(os.environ.get('MUSEGADGET_STATE_DIR') or (Path.home() / 'Library/Application Support/MuseMacGadget'))
    paired = (state_dir / 'pairing.json').is_file()
    return {
        'ok': True,
        'provider': 'Muse',
        'connected': registered,
        'paired': paired,
        'museName': muse_name,
        'nativeVoice': _native_voice_enabled(),
        'tools': sorted(COMMANDS.keys()),
    }


def serve(token, port):
    class Handler(BaseHTTPRequestHandler):
        def log_message(self, *_):
            pass

        def output(self, status, value):
            body = json.dumps(value, ensure_ascii=False).encode()
            self.send_response(status)
            self.send_header('Content-Type', 'application/json; charset=utf-8')
            self.send_header('Content-Length', str(len(body)))
            self.send_header('Cache-Control', 'no-store')
            self.end_headers()
            try:
                self.wfile.write(body)
            except OSError:
                pass

        def _authorized(self):
            return (not self.headers.get('Origin')
                    and hmac.compare_digest(self.headers.get('Authorization', '').encode(), ('Bearer ' + token).encode()))

        def do_GET(self):
            if self.path != '/health':
                return self.output(404, {})
            if not self._authorized():
                return self.output(401, {})
            return self.output(200, _health_payload())

        def do_POST(self):
            global pending
            streaming = False
            if self.path != '/v1/chat/completions':
                return self.output(404, {})
            if not self._authorized():
                return self.output(401, {})
            try:
                self.connection.settimeout(6)
                size = int(self.headers.get('Content-Length', '0'))
                if not 0 < size <= 3_000_000:
                    return self.output(400, {})
                payload = json.loads(self.rfile.read(size))
                wav = base64.b64decode(payload['voiceWav'], validate=True) if payload.get('voiceWav') else None
                if wav and (len(wav) > 2_000_000 or wav[:4] != b'RIFF' or wav[8:12] != b'WAVE'):
                    return self.output(400, {})
                message = payload['messages'][-1]
                text = message['content']
                if message['role'] != 'user' or not isinstance(text, str) or (not wav and not text.strip()) or len(text) > 8000:
                    return self.output(400, {})
                reset_session = bool(payload.get('resetSession'))
                os_context = payload.get('osContext') if isinstance(payload.get('osContext'), dict) else None
            except (OSError, ValueError, TypeError, KeyError, IndexError):
                return self.output(400, {})

            queued = {
                'id': str(uuid.uuid4()),
                'done': threading.Event(),
                'audio_done': threading.Event(),
                'wake': threading.Event(),
                'events': [],
                'actions': [],
                'tools': [],
                'os_context': os_context,
            }
            with lock:
                target = current
                busy = pending is not None
                if target and not busy:
                    pending = queued
            if not target or busy:
                return self.output(409 if busy else 404, {})
            try:
                reply = asyncio.run_coroutine_threadsafe(
                    deliver(target[0], queued['id'], text, wav, reset_session=reset_session, os_context=os_context),
                    target[1],
                )
                if payload.get('stream'):
                    self.send_response(200)
                    self.send_header('Content-Type', 'application/x-ndjson')
                    self.send_header('Cache-Control', 'no-store')
                    self.end_headers()
                    streaming = True
                    last = ''
                    heard = ''
                    ev_idx = 0
                    deadline = time.monotonic() + 58

                    def emit(record):
                        self.wfile.write((json.dumps(record, ensure_ascii=False) + '\n').encode())
                        self.wfile.flush()

                    while time.monotonic() < deadline:
                        with lock:
                            new_events = queued['events'][ev_idx:]
                            ev_idx += len(new_events)
                            cur_transcript = queued.get('transcript', '')
                            cur_partial = queued.get('partial', '')
                            if queued['done'].is_set() and not cur_partial:
                                cur_partial = queued.get('text', '')
                            queued['wake'].clear()
                        for ev in new_events:
                            emit(ev)
                        if cur_transcript and cur_transcript != heard:
                            heard = cur_transcript
                            emit({'state': 'transcript', 'transcript': heard})
                        if cur_partial and cur_partial != last:
                            emit({'state': 'partial', 'answer': cur_partial})
                            last = cur_partial
                        if reply.done():
                            if reply.exception() is not None:
                                break
                            if not reply.result():
                                emit({'state': 'unavailable'})
                                return
                            if queued['done'].is_set() and (not _native_voice_enabled() or queued['audio_done'].is_set()):
                                break
                            if not queued['done'].is_set():
                                break
                        if queued['done'].is_set() and (not _native_voice_enabled() or queued['audio_done'].is_set() or queued['done_at'] + 18 < time.monotonic()):
                            break
                        queued['wake'].wait(0.05)

                    with lock:
                        rem_events = queued['events'][ev_idx:]
                    for ev in rem_events:
                        emit(ev)

                    if queued['done'].is_set():
                        answer_text = queued.get('text') or queued.get('partial') or '已处理完成。'
                        out = {
                            'state': 'answered',
                            'answer': answer_text,
                            'actions': queued['actions'],
                            'tools': queued['tools'],
                        }
                        if queued.get('audio'):
                            out['audio'] = queued['audio']
                        elif _native_voice_enabled():
                            out['audioError'] = queued.get('audio_error', 'Muse 未返回可播放的原声')
                        emit(out)
                    elif queued.get('actions') or queued.get('skill_receipt'):
                        record = queued.get('skill_receipt') or {}
                        d = record.get('draft')
                        timer = record.get('timer')
                        if d:
                            status_txt = f"已准备好 {d['minutes']} 分钟番茄草稿，请在屏幕上确认添加。"
                        elif timer:
                            status_txt = f"番茄时钟还剩 {timer['remaining']} 秒。"
                        else:
                            status_txt = '已完成本地服务操作。'
                        emit({'state': 'answered', 'answer': status_txt, 'actions': queued['actions'], 'tools': queued['tools']})
                    else:
                        emit({'state': 'uncertain'})
                    return

                if not reply.result(timeout=20):
                    return self.output(404, {})
                if not queued['done'].wait(25):
                    return self.output(504, {})
                return self.output(200, {'choices': [{'message': {'content': queued['text']}}], 'actions': queued['actions']})
            except Exception:
                if streaming:
                    try:
                        emit({'state': 'uncertain'})
                    except OSError:
                        pass
                    return
                return self.output(504, {})
            finally:
                with lock:
                    if pending is queued:
                        pending = None

    class ReusableHTTPServer(ThreadingHTTPServer):
        allow_reuse_address = True
        daemon_threads = True

    server = None
    for attempt in range(8):
        try:
            server = ReusableHTTPServer(('127.0.0.1', port), Handler)
            break
        except OSError:
            if attempt == 7:
                raise
            time.sleep(0.25)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server


if __name__ == '__main__':
    workbench_server.init()
    os_backend.seed_starter_services(workbench_server.connect, ROOT)
    host.service.Service = ConnectedService
    host.service.LinkSession = DiagnosticSession
    token_file = Path(os.environ.get('LEGO_PERSONAL_AGENT_KEY_FILE', str(ROOT / '.runtime' / 'muse-bridge-token')))
    token_file.parent.mkdir(parents=True, exist_ok=True)
    token = local_token(token_file)
    port = int(os.environ.get('LEGO_PERSONAL_AGENT_PORT', '8767'))
    server = serve(token, port)
    print(f'Lego OS Muse bridge HTTP listening on http://127.0.0.1:{port}', flush=True)
    try:
        raise SystemExit(host.main(host.Application(state_factory=DisplayState, executor_factory=Executor, command_specs=COMMANDS)))
    finally:
        server.shutdown()
        server.server_close()
