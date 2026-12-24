"""Local-only delivery controller. Run from repository root."""
import fcntl
import hashlib
import html
import json
import os
import re
import secrets
import shutil
import subprocess
import sys
import time
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

base = Path('.delivery')
state = base / 'active.json'
candidate = base / 'candidate'
releases = base / 'releases'
current = base / 'current'
controls = ['abyss', 'monolith', 'entropy', 'void']
reports = {'review.md', 'variety.md', 'architecture.md'}
domains = 'corpus language script layout form scene motion interaction'.split()
phases = {20: 'Прекрати расширение, интегрируй работы.',
          25: 'Проверяй сборку, браузер и art-director.',
          30: 'Пора закрыть этап: ship или miss. Доведи проверку, не прерывай её.'}


def require(ok, message):
    if not ok:
        raise SystemExit(message)


def git(*args):
    return subprocess.check_output(['git', *args], text=True).strip()


def save(path, data):
    tmp = path.with_suffix('.tmp')
    tmp.write_text(json.dumps(data, ensure_ascii=False, indent=2))
    tmp.replace(path)


def load(path=state):
    return json.loads(path.read_text()) if path.exists() else {}


def start(session, now):
    old = load()
    if old:
        require(old['session'] == session, 'Already active: check status before pause')
        return
    base.mkdir(exist_ok=True)
    save(state, dict(session=session, started=now, phase=0, head=git('rev-parse', 'HEAD'),
                     cycle=secrets.token_hex(8), misses=0))


def hook(event, now):
    s = load()
    if not s or event.get('agent_id') or event.get('session_id') != s['session']:
        return {}
    name = event['hook_event_name']
    if name in ('SessionEnd', 'Interrupt') or (name == 'UserPromptSubmit' and
            event.get('prompt', '').strip().lower() in ('стоп', 'stop', 'пауза', '/develop stop')):
        state.unlink(missing_ok=True)
        return {}
    elapsed = int((now - s['started']) // 60)
    phase = max([p for p in phases if elapsed >= p] or [0])
    message = f'Pseudolith: {elapsed} мин. ' + phases.get(phase, 'Продолжай текущую цель.')
    if name == 'Stop':
        if event.get('stop_hook_active') and s.get('retry'):
            state.unlink(missing_ok=True)
            return {}
        save(state, dict(s, retry=True))
        return dict(decision='block', reason=message + ' Автономный режим: продолжай по docs/delivery.md. При блокере выполни pause.')
    if name == 'PostToolBatch':
        if phase > s['phase']:
            save(state, dict(s, phase=phase, retry=False))
            return dict(hookSpecificOutput=dict(hookEventName=name, additionalContext=message))
        if s.get('retry'):
            save(state, dict(s, retry=False))
    return {}


def build_site(folder, seeds, number):
    script = Path('scripts/verify-site')
    require(script.is_file(), 'First implement scripts/verify-site per docs/delivery.md')
    with (folder / 'checks.log').open('w') as log:
        subprocess.run(['sh', str(script), str(folder.resolve()), number, *seeds],
                       stdout=log, stderr=subprocess.STDOUT, check=True)


def fingerprint(folder):
    digest = hashlib.sha256()
    for path in sorted(folder.rglob('*')):
        require(not path.is_symlink(), 'No symlinks in release')
        if path.is_file() and str(path.relative_to(folder)) not in reports | {'manifest.json'}:
            digest.update(str(path.relative_to(folder)).encode() + b'\0')
            with path.open('rb') as f:
                for block in iter(lambda: f.read(1048576), b''):
                    digest.update(block)
    return digest.hexdigest()


def clean_head():
    require(not git('status', '--porcelain', '--untracked-files=normal'), 'Commit stage first; do not include unrelated edits')
    return git('rev-parse', 'HEAD')


def prepare(build=build_site):
    s = load()
    require(s, 'Inactive')
    head = clean_head()
    previous = load(current/'manifest.json')
    require(head != previous.get('head'), 'No new revision')
    number = str(int(previous.get('number', 0))+1).zfill(3)
    seeds = controls + [secrets.token_hex(6) for _ in range(3)]
    if candidate.exists():
        shutil.rmtree(candidate)
    candidate.mkdir(parents=True)
    build(candidate, seeds, number)
    index = candidate/'site/index.html'
    require(index.is_file() and index.stat().st_size, 'Missing site/index.html')
    for seed in [*seeds, 'layouts', 'lettering']:
        with (candidate/(seed+'.png')).open('rb') as image:
            require(image.read(8) == b'\x89PNG\r\n\x1a\n', 'Invalid PNG')
    sample = load(candidate/'diversity.json')
    blind = sample.get('seeds', [])
    require(len(blind) == len(set(blind)) == 24 and all(
            sample.get(key) and len(set(sample[key][0].get('seeds', []))) == 2 and
            set(sample[key][0]['seeds']).issubset(blind) for key in ('layouts', 'lettering')),
            'Need 24 distinct samples and nearest pairs for layout and lettering')
    require(clean_head() == head, 'Sources changed during checks')
    save(candidate/'manifest.json', dict(head=head, number=number, seeds=seeds,
         cycle=s['cycle'], digest=fingerprint(candidate)))
    print('Ready for three independent reviews:', number, seeds)


def check_reviews(manifest):
    def read(name):
        path = candidate/name
        require(path.is_file(), f'Missing {name}')
        return path.read_text().splitlines()

    art = read('review.md')
    comparison = '\n'.join(art[3:])
    require(art[:3] == ['PASS', 'Стиль: PASS', 'Амбиция: PASS'] and
            any(seed in comparison for seed in controls) and
            any(seed in comparison for seed in manifest['seeds'] if seed not in controls),
            'Need a new design and comparison on candidate seeds')
    sample = load(candidate/'diversity.json')
    variety = read('variety.md')
    evidence = '\n'.join(variety[3:])
    require(variety[:3] == ['PASS', 'Вариативность: PASS', 'Письмо: PASS'] and
            all(seed in evidence for key in ('layouts', 'lettering') for seed in sample[key][0]['seeds']),
            'Need independent layout and lettering decisions on both nearest pairs')
    audit = read('architecture.md')
    prior = load(current/'manifest.json').get('head', 'initial')
    require(audit[:2] == ['PASS', prior[:12]+'..'+manifest['head'][:12]] and len(audit)==2+len(domains),
            'Need an architecture audit against the current Stable')
    changed = 0
    for key, line in zip(domains, audit[2:]):
        status, _, proof = line.partition(' — ')
        require(status in (key+': NEW', key+': SAME') and re.search(r'\.\w+:\d+', proof) and
                any(seed in proof for seed in manifest['seeds']), f'Missing evidence for {key}')
        changed += status == key+': NEW'
    require(changed*2 >= len(domains), 'Less than half the generator architecture changed')


def finish(action, summary):
    s = load()
    require(s and summary.strip(), 'Need active cycle and result')
    now = time.time()
    record = dict(action=action, summary=summary, started=s['started'], ended=now,
                  head=git('rev-parse', 'HEAD'))
    if action == 'ship':
        m = load(candidate/'manifest.json')
        require(m.get('cycle') == s['cycle'] and m['head'] == clean_head(), 'Re-run prepare')
        require(fingerprint(candidate) == m['digest'], 'Candidate changed; re-run prepare')
        check_reviews(m)
        n = m['number']
        require(n.isdigit(), 'Invalid version')
        target = releases/n
        releases.mkdir(exist_ok=True)
        require(not target.exists(), 'Existing release; inspect before recovery')
        save(candidate/'manifest.json', dict(m, **record))
        link = base/'next'
        link.unlink(missing_ok=True)
        link.symlink_to(Path('releases')/n)
        git('tag', 'checkpoint/'+n, m['head'])
        candidate.rename(target)
        link.replace(current)
        record['number'] = n
    with (base/'history.jsonl').open('a') as log:
        print(json.dumps(record, ensure_ascii=False), file=log)
    misses = s['misses']+1 if action == 'miss' else 0
    save(state, dict(s, started=now, phase=0, retry=False, head=record['head'],
                     cycle=secrets.token_hex(8), misses=misses))
    print(record, 'consecutive misses:', misses)


def gallery():
    rows = ['<meta charset=utf-8><title>Pseudolith</title><style>body{background:#111;color:#eee;font:16px system-ui} img{width:100%}td{min-width:190px}table{width:100%}</style><table>']
    for folder in sorted(releases.glob('[0-9]*'), key=lambda p:int(p.name), reverse=True):
        m = load(folder/'manifest.json')
        rows.append(f'<tr><th>v{folder.name}</th><td colspan=7>'+html.escape(m['summary'])+'</td></tr><tr><td>'+m['head'][:8]+'</td>')
        for seed in m['seeds']:
            rows.append(f'<td>{seed}<img loading="lazy" src="{folder.name}/{seed}.png"></td>')
        rows.append('</tr>')
    return (''.join(rows)+'</table>').encode()


class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def list_directory(self, path):
        self.send_error(404)

    def send_head(self):
        path = urlsplit(self.path).path
        if path == '/__history/':
            import io
            body = gallery()
            self.send_response(200)
            self.send_header('Content-Type', 'text/html; charset=utf-8')
            self.send_header('Content-Length', str(len(body)))
            self.end_headers()
            return io.BytesIO(body)
        if path.startswith('/__history/'):
            parts = path.split('/')
            if len(parts) != 4 or not parts[2].isdigit() or parts[3] not in [
                    x+'.png' for x in load(releases/parts[2]/'manifest.json').get('seeds', [])]:
                self.send_error(404)
                return None
            self.directory = str(releases)
            self.path = '/'.join(parts[2:])
        else:
            if not current.exists():
                self.send_error(503, 'No verified release yet')
                return None
            self.directory = str(current.resolve()/'site')
        return super().send_head()


def main(cmd, *args):
    os.chdir(Path(__file__).resolve().parents[1])
    if cmd == 'serve':
        ThreadingHTTPServer(('127.0.0.1', 4173), Handler).serve_forever()
        return
    if cmd == 'hook' and not state.exists():
        return
    base.mkdir(exist_ok=True)
    event = json.load(sys.stdin) if cmd == 'hook' else None
    with (base/'lock').open('a') as lock:
        if cmd not in ('prepare', 'status'):
            fcntl.flock(lock, fcntl.LOCK_EX)
        if cmd == 'hook':
            output = hook(event, time.time())
            if output:
                print(json.dumps(output))
        elif cmd == 'start':
            start(args[0], time.time())
        elif cmd == 'pause':
            state.unlink(missing_ok=True)
        elif cmd == 'status':
            print(load(), 'Stable:', load(current/'manifest.json'))
        elif cmd == 'prepare':
            prepare()
        elif cmd in ('ship', 'miss'):
            finish(cmd, ' '.join(args))
        else:
            raise SystemExit('start SESSION | pause | status | prepare | ship SUMMARY | miss REASON | serve')


if __name__ == '__main__':
    main(*sys.argv[1:])
