import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from urllib.request import urlopen
from http.server import ThreadingHTTPServer
from threading import Thread

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
import delivery as d


class Delivery(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.addCleanup(os.chdir, Path.cwd())
        os.chdir(tmp.name)
        self.git('init', '-q')
        Path('.git/info/exclude').write_text('/.delivery/\n')
        self.commit('initial')
        d.start('session', 100)

    def git(self, *args):
        return subprocess.check_output(['git', *args], text=True).strip()

    def commit(self, value):
        Path('source').write_text(value)
        self.git('add', 'source')
        self.git('-c', 'user.name=Test', '-c', 'user.email=test@example.org', 'commit', '-qm', value)

    def test_clock(self):
        def event(name='PostToolBatch', **kwargs):
            return dict(session_id='session', hook_event_name=name, **kwargs)
        self.assertFalse(d.hook(event(), 1299))
        self.assertFalse(d.hook(event(agent_id='child'), 1300))
        for now, label in [(1300, '20'), (1600, '25'), (1900, '30')]:
            self.assertIn(label, str(d.hook(event(), now)))
            self.assertFalse(d.hook(event(), now+1))
        self.assertEqual('block', d.hook(event('Stop'), 1902)['decision'])
        self.assertFalse(d.hook(event('Interrupt'), 1903))
        self.assertFalse(d.hook(event('Stop'), 1904))

    def test_isolation(self):
        for event in ('Interrupt', 'Stop', 'SessionEnd'):
            self.assertFalse(d.hook(dict(session_id='other', hook_event_name=event), 1900))
        self.assertTrue(d.load())
        d.hook(dict(session_id='session', hook_event_name='UserPromptSubmit', prompt='стоп'), 1901)
        self.assertFalse(d.load())

    def test_stable(self):
        self.commit('first')
        server = ThreadingHTTPServer(('127.0.0.1', 0), d.Handler)
        self.addCleanup(server.server_close)
        self.addCleanup(server.shutdown)
        Thread(target=server.serve_forever, daemon=True).start()
        url = 'http://127.0.0.1:%d/' % server.server_port
        def build(folder, seeds, number):
            (folder/'site').mkdir()
            (folder/'site/index.html').write_text('v'+number)
            d.save(folder/'diversity.json', dict(seeds=[f'seed{i}' for i in range(24)],
                 layouts=[dict(seeds=['seed1','seed2'])], lettering=[dict(seeds=['seed3','seed4'])]))
            for seed in [*seeds, 'layouts', 'lettering']:
                (folder/(seed+'.png')).write_bytes(b'\x89PNG\r\n\x1a\n' + b'test')
        d.prepare(build)
        with self.assertRaises(SystemExit):
            d.finish('ship', 'missing review')
        def reviews():
            prev = d.load(d.current/'manifest.json').get('head', 'initial')
            manifest = d.load(d.candidate/'manifest.json')
            head = manifest['head']
            audit = ['PASS', prev[:12]+'..'+head[:12]]
            for i, key in enumerate('corpus language script layout form scene motion interaction'.split()):
                audit.append(key+(': NEW' if i<4 else ': SAME')+' — src/file.js:10 abyss')
            return {'review.md':'PASS\nСтиль: PASS\nАмбиция: PASS\nabyss vs '+manifest['seeds'][-1],
                    'variety.md':'PASS\nВариативность: PASS\nПисьмо: PASS\nseed1 seed2 vs seed3 seed4',
                    'architecture.md':'\n'.join(audit)}

        def ship(**overrides):
            for name, text in (reviews() | overrides).items():
                (d.candidate/name).write_text(text)
            d.finish('ship', 'visible change')

        for name, text in reviews().items():
            lines = text.splitlines()
            rejected = ['', '\n'.join(lines[:-1]), text.replace('PASS','REVISE',1)]
            if name=='architecture.md':
                rejected.extend([text.replace('NEW','SAME',1), text.replace('corpus:', 'layout:'),
                                 text.replace('initial', 'stale'), text.replace(lines[2], 'corpus: NEW'),
                                 text.replace('src/file.js:10', 'unverified')])
            else:
                for i in (1,2):
                    rejected.append(text.replace(lines[i], lines[i].replace('PASS','REVISE')))
            if name=='review.md':
                rejected.append(text.replace('abyss', 'unknown'))
            if name=='variety.md':
                rejected.append(text.replace('seed4', 'unrelated'))
            for verdict in rejected:
                with self.subTest(name=name, verdict=verdict), self.assertRaises(SystemExit):
                    ship(**{name:verdict})
                self.assertFalse(d.current.exists())
        ship()
        self.assertEqual(urlopen(url).read(), b'v001')
        self.assertIn(b'abyss', urlopen(url+'__history/').read())
        self.assertTrue(urlopen(url+'__history/001/abyss.png').read().startswith(b'\x89PNG'))
        self.commit('second')
        with self.assertRaises(RuntimeError):
            d.prepare(lambda *_: self.fail_build())
        d.finish('miss', 'build failed')
        self.assertEqual(urlopen(url).read(), b'v001')
        d.prepare(build)
        (d.candidate/'site/index.html').write_text('tampered')
        with self.assertRaises(SystemExit):
            ship()
        self.assertEqual(urlopen(url).read(), b'v001')
        d.prepare(build)
        ship()
        self.assertEqual(urlopen(url).read(), b'v002')
        self.assertEqual(self.git('tag').splitlines(), ['checkpoint/001', 'checkpoint/002'])

    def fail_build(self):
        raise RuntimeError('failed')
