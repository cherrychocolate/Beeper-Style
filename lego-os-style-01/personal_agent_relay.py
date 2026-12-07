"""Local gateway to the user's paired Muse personal agent + bridge lifecycle."""
import http.client
import json
import os
from pathlib import Path
import re
import signal
import subprocess
import time

ROOT = Path(__file__).resolve().parent
MUSE_DIR = ROOT / '.runtime' / 'muse-gadget-macos'
MUSE_STATE_DIR = ROOT / '.runtime' / 'muse-state'
MUSE_TOKEN_FILE = ROOT / '.runtime' / 'muse-bridge-token'
MUSE_BRIDGE_LOG = ROOT / 'data' / 'muse-bridge.log'
MUSE_BRIDGE_PID = ROOT / 'data' / 'muse-bridge.pid'
DEFAULT_MUSE_PORT = 8767


def config():
    provider = os.environ.get('LEGO_PERSONAL_AGENT_PROVIDER', '')
    if provider not in ('Muse', 'Dot', 'Grok Bot'):
        return None
    try:
        port = int(os.environ.get('LEGO_PERSONAL_AGENT_PORT', '0'))
        key_file = Path(os.environ['LEGO_PERSONAL_AGENT_KEY_FILE'])
        if not 0 < port < 65536 or key_file.stat().st_mode & 0o077:
            return None
        key = key_file.read_text().strip()
        if not key or any(not 33 <= ord(ch) <= 126 for ch in key):
            return None
    except (OSError, KeyError, ValueError):
        return None
    return provider, port, key


def _read_env_token():
    env_file = MUSE_DIR / '.env'
    if not env_file.is_file():
        return False
    try:
        for line in env_file.read_text(encoding='utf-8', errors='ignore').splitlines():
            m = re.match(r'^\s*MUSE_SDK_TOKEN\s*=\s*["\']?([^"\'\s#]+)["\']?', line)
            if m and m.group(1):
                return True
    except OSError:
        return False
    return False


def _pairing_device_name():
    if not MUSE_BRIDGE_LOG.is_file():
        return None
    try:
        tail = MUSE_BRIDGE_LOG.read_text(encoding='utf-8', errors='ignore')[-4000:]
        matches = re.findall(r'MuseGadget[A-Za-z0-9]{4,16}', tail)
        return matches[-1] if matches else None
    except OSError:
        return None


def _find_pairing_file():
    for candidate in (MUSE_STATE_DIR / 'pairing.json', Path.home() / 'Library/Application Support/MuseMacGadget/pairing.json'):
        try:
            if candidate.is_file():
                return candidate
        except OSError:
            continue
    return None


def status():
    cfg = config()
    venv_py = MUSE_DIR / '.venv' / 'bin' / 'python'
    native_bin = MUSE_DIR / 'build' / 'Muse Mac Gadget.app' / 'Contents' / 'MacOS' / 'MuseMacPeripheral'
    pairing_file = _find_pairing_file()
    info = {
        'provider': cfg[0] if cfg else 'Muse',
        'configured': bool(cfg),
        'port': cfg[1] if cfg else DEFAULT_MUSE_PORT,
        'adapterInstalled': venv_py.is_file(),
        'nativeBuilt': native_bin.is_file(),
        'tokenConfigured': _read_env_token(),
        'paired': bool(pairing_file),
        'bridgeRunning': False,
        'connected': False,
        'museName': None,
        'nativeVoice': os.environ.get('LEGO_MUSE_NATIVE_VOICE', '1') != '0',
        'pairingDeviceName': _pairing_device_name(),
        'tools': [],
    }
    if not cfg:
        return info
    _, port, key = cfg
    client = http.client.HTTPConnection('127.0.0.1', port, timeout=1.0)
    try:
        client.request('GET', '/health', headers={'Authorization': 'Bearer ' + key})
        with client.getresponse() as resp:
            if resp.status == 200:
                health = json.loads(resp.read(65536))
                info['bridgeRunning'] = True
                info['connected'] = bool(health.get('connected'))
                info['paired'] = bool(health.get('paired') or info['paired'])
                info['museName'] = health.get('museName')
                info['nativeVoice'] = bool(health.get('nativeVoice', True))
                info['tools'] = health.get('tools') or []
    except Exception:
        pass
    finally:
        client.close()
    return info


def _stop_bridge():
    if not MUSE_BRIDGE_PID.is_file():
        return
    try:
        pid = int(MUSE_BRIDGE_PID.read_text().strip())
        os.kill(pid, signal.SIGTERM)
        alive = True
        for _ in range(30):
            try:
                os.kill(pid, 0)
                time.sleep(0.1)
            except OSError:
                alive = False
                break
        if alive:
            try:
                os.kill(pid, signal.SIGKILL)
                time.sleep(0.25)
            except OSError:
                pass
    except (OSError, ValueError):
        pass
    try:
        MUSE_BRIDGE_PID.unlink(missing_ok=True)
    except OSError:
        pass


def start_bridge(mode='run'):
    if mode not in ('run', 'pair'):
        raise ValueError('仅支持 run 或 pair 模式')
    venv_py = MUSE_DIR / '.venv' / 'bin' / 'python'
    if not venv_py.is_file():
        raise ValueError('Muse macOS 适配器尚未安装')
    env_file = MUSE_DIR / '.env'
    if not _read_env_token():
        raise ValueError('请先填写并保存 Muse SDK Token')
    pairing_file = _find_pairing_file()
    state_dir = pairing_file.parent if pairing_file else MUSE_STATE_DIR
    state_dir.mkdir(parents=True, exist_ok=True, mode=0o700)
    if mode == 'run' and not pairing_file:
        raise ValueError('尚未与手机 Muse 配对，请先点击“开始蓝牙配对”')
    if mode == 'pair' and pairing_file:
        mode = 'run'

    from lego_pa_mcp import local_token
    MUSE_TOKEN_FILE.parent.mkdir(parents=True, exist_ok=True)
    local_token(MUSE_TOKEN_FILE)
    port = int(os.environ.get('LEGO_PERSONAL_AGENT_PORT', str(DEFAULT_MUSE_PORT)))
    os.environ['LEGO_PERSONAL_AGENT_PROVIDER'] = 'Muse'
    os.environ['LEGO_PERSONAL_AGENT_PORT'] = str(port)
    os.environ['LEGO_PERSONAL_AGENT_KEY_FILE'] = str(MUSE_TOKEN_FILE)
    os.environ['LEGO_MUSE_NATIVE_VOICE'] = '1'

    _stop_bridge()
    MUSE_BRIDGE_LOG.parent.mkdir(parents=True, exist_ok=True)
    MUSE_BRIDGE_LOG.write_text('', encoding='utf-8')
    env = {
        **os.environ,
        'LEGO_PERSONAL_AGENT_PROVIDER': 'Muse',
        'LEGO_PERSONAL_AGENT_PORT': str(port),
        'LEGO_PERSONAL_AGENT_KEY_FILE': str(MUSE_TOKEN_FILE),
        'LEGO_MUSE_NATIVE_VOICE': '1',
        'MUSEGADGET_STATE_DIR': str(state_dir),
    }
    cmd = [
        str(venv_py), str(ROOT / 'muse_mac_bridge.py'), mode,
        '--env-file', str(env_file),
        '--state-dir', str(state_dir),
        '--native-app', str(MUSE_DIR / 'build' / 'Muse Mac Gadget.app'),
        '--name', 'LegoOS-Kai',
        '--no-browser',
    ]
    with open(MUSE_BRIDGE_LOG, 'ab') as log:
        proc = subprocess.Popen(cmd, cwd=ROOT, env=env, stdin=subprocess.DEVNULL, stdout=log, stderr=log, start_new_session=True)
    MUSE_BRIDGE_PID.write_text(str(proc.pid), encoding='utf-8')
    for _ in range(25):
        st = status()
        if st['bridgeRunning'] and (mode == 'run' or st['pairingDeviceName']):
            return st
        if proc.poll() is not None:
            tail = MUSE_BRIDGE_LOG.read_text(encoding='utf-8', errors='ignore')[-400:].strip()
            raise ValueError(tail or 'Muse 桥接启动失败，请检查 SDK Token 与蓝牙权限')
        time.sleep(0.2)
    return status()


def muse_setup(p):
    p = p if isinstance(p, dict) else {}
    action = str(p.get('action') or 'status').strip().lower()
    if action == 'save-token':
        token = str(p.get('token') or '').strip()
        if not token or len(token) < 8 or len(token) > 4096 or any(ch.isspace() for ch in token):
            raise ValueError('Muse SDK Token 格式无效')
        MUSE_DIR.mkdir(parents=True, exist_ok=True)
        env_file = MUSE_DIR / '.env'
        fd = os.open(env_file, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
        with os.fdopen(fd, 'w', encoding='utf-8') as fh:
            fh.write(f'MUSE_SDK_TOKEN="{token}"\n')
        os.chmod(env_file, 0o600)
        return status()
    if action == 'pair':
        return start_bridge('pair')
    if action == 'start':
        return start_bridge('run')
    if action == 'stop':
        _stop_bridge()
        return status()
    return status()


def turn(payload, emit=None):
    cfg = config()
    if not cfg:
        return {'state': 'unavailable'}
    provider, port, key = cfg
    messages = payload.get('messages')
    if (not isinstance(messages, list) or not 1 <= len(messages) <= 13
            or any(not isinstance(m, dict) or m.get('role') not in ('user', 'assistant')
                   or not isinstance(m.get('content'), str) or len(m['content']) > 8000 for m in messages)
            or messages[-1]['role'] != 'user'):
        raise ValueError('对话内容无效或过长')
    client = http.client.HTTPConnection('127.0.0.1', port, timeout=2)
    try:
        try:
            client.connect()
        except OSError:
            return {'state': 'unavailable', 'provider': provider}
        client.sock.settimeout(65)
        streaming = emit is not None and provider == 'Muse'
        voice = payload.get('voiceWav')
        if voice is not None and (provider != 'Muse' or not streaming or not isinstance(voice, str) or len(voice) > 2_800_000):
            raise ValueError('语音输入无效')
        req_body = {
            'model': os.environ.get('LEGO_PERSONAL_AGENT_MODEL', 'dot'),
            'messages': messages,
            'stream': streaming,
        }
        if voice:
            req_body['voiceWav'] = voice
        if payload.get('resetSession'):
            req_body['resetSession'] = True
        os_ctx = payload.get('osContext')
        if isinstance(os_ctx, dict) and len(json.dumps(os_ctx, ensure_ascii=False)) <= 8192:
            req_body['osContext'] = os_ctx
        body = json.dumps(req_body).encode()
        client.request('POST', '/v1/chat/completions', body,
                       {'Authorization': 'Bearer ' + key, 'Content-Type': 'application/json'})
        with client.getresponse() as response:
            if response.status in (401, 403, 404):
                return {'state': 'unavailable', 'provider': provider}
            if response.status != 200:
                return {'state': 'uncertain', 'provider': provider}
            if streaming and response.getheader('Content-Type', '').startswith('application/x-ndjson'):
                for _ in range(512):
                    line = response.readline(3_000_001)
                    if not line or len(line) > 3_000_000:
                        break
                    record = json.loads(line)
                    state = record.get('state')
                    if state == 'transcript' and voice and isinstance(record.get('transcript'), str):
                        emit({'state': 'transcript', 'transcript': record['transcript'][:2000]})
                        continue
                    if state == 'tool' and isinstance(record.get('tool'), str):
                        emit({
                            'state': 'tool',
                            'tool': record['tool'][:80],
                            'label': str(record.get('label') or record['tool'])[:80],
                            'status': str(record.get('status') or 'running')[:20],
                            **({'error': str(record['error'])[:240]} if record.get('error') else {}),
                        })
                        continue
                    if state == 'ui' and isinstance(record.get('action'), dict):
                        emit({'state': 'ui', 'action': record['action']})
                        continue
                    if state in ('answered', 'partial'):
                        answer = record.get('answer')
                        if not isinstance(answer, str) or not answer.strip() or len(answer) > 8000:
                            break
                        value = {'state': state, 'provider': provider, 'answer': answer}
                        if state == 'answered':
                            audio = record.get('audio')
                            if provider == 'Muse' and isinstance(audio, str) and 0 < len(audio) <= 2_800_000:
                                value['audio'] = audio
                            if isinstance(record.get('audioError'), str):
                                value['audioError'] = record['audioError'][:200]
                            if isinstance(record.get('actions'), list):
                                value['actions'] = record['actions'][:12]
                            if isinstance(record.get('tools'), list):
                                value['tools'] = record['tools'][:12]
                            return value
                        emit(value)
                    elif state in ('unavailable', 'uncertain'):
                        return {'state': state, 'provider': provider}
                    else:
                        break
                return {'state': 'uncertain', 'provider': provider}
            text = json.loads(response.read(262145))['choices'][0]['message']['content']
            if not isinstance(text, str) or not text.strip() or len(text) > 50000:
                return {'state': 'uncertain', 'provider': provider}
            return {'state': 'answered', 'provider': provider, 'answer': text}
    except (OSError, ValueError, KeyError, TypeError, IndexError, http.client.HTTPException):
        return {'state': 'uncertain', 'provider': provider}
    finally:
        client.close()
