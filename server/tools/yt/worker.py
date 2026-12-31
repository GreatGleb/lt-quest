#!/usr/bin/env python3
"""The laptop side of «🎬 Видео → уроки» (server/routes/yt.js). A systemd timer starts it once a minute: it asks the site for work and, when there
is none, ends at once. Everything of a job is kept in ~/.local/share/ltq-yt/jobs/<id>/, so after a switch-off it goes on where it stopped.
usage: worker.py          one question (and the job, if there is one)
       worker.py --set-key    asks for the key from the site and saves it"""
import fcntl, json, os, re, shutil, subprocess, sys, time, urllib.request
HERE = os.path.dirname(os.path.abspath(__file__)); HOME = os.environ.get('LTQ_YT_HOME') or os.path.expanduser('~/.local/share/ltq-yt')
CFG = HOME + '/config.json'
WHISPER = {'lt': 'lt', 'sk': 'sk', 'nb': 'no', 'pl': 'pl', 'de': 'de', 'en': 'en'}; SUBS = dict(WHISPER, nb='nb,no')
NTS = {'lt': ['ru', 'en'], 'sk': ['ru'], 'nb': ['ru'], 'pl': ['ru'], 'de': ['ru'], 'en': ['ru']}; LES = {'ru': 'Урок', 'en': 'Lesson'}
NEED_MB = 5000
WHY = {'live': 'это прямой эфир', 'long': 'видео длиннее 45 минут', 'embed': 'автор запретил показывать видео на других сайтах',
       'account': 'Firefox вошёл в YouTube под другим аккаунтом'}

class Stop(Exception): pass     # an error to show on the site
class Taken(Exception): pass    # another video has a chapter with this title
class Gone(Exception): pass     # the job was removed on the site
def log(*a): print(time.strftime('%H:%M:%S'), *a, flush=True)
def load(p): return json.load(open(p, encoding='utf8'))
def save(p, v):
    with open(p + '.tmp', 'w', encoding='utf8') as f: json.dump(v, f, ensure_ascii=False, indent=1)
    os.replace(p + '.tmp', p)

class Site:
    def __init__(s, cfg): s.cfg = cfg; s.id = None; s.course = 'lt'
    def call(s, path, tries=1, **b):
        body = json.dumps(dict(path=path, body=dict(dict(course=s.course, ntLang='ru', fmt=2, key=s.cfg['key'], **({'id': s.id} if s.id else {})), **b)), ensure_ascii=False).encode()
        for k in range(tries):
            try:
                with urllib.request.urlopen(urllib.request.Request(s.cfg['url'], body, {'Content-Type': 'text/plain;charset=utf-8'}), timeout=90) as r: a = json.load(r)
                break
            except (OSError, ValueError):
                if k == tries - 1: raise
                time.sleep(min(300, 5 * 2 ** k))
        if a.get('code') == 'yt_no_job': raise Gone()
        if a.get('code') == 'yt_title': raise Taken()
        if a.get('error'): raise Stop(a['error'])
        return a
    def step(s, name, pct=0, **b):
        log(name, pct, b or '')
        try: s.call('yt-status', step=name, pct=pct, **b)
        except OSError as e: log('no network:', e)       # the work itself goes on

def free_mb(): return int(re.search(r'MemAvailable:\s+(\d+)', open('/proc/meminfo').read())[1]) // 1024

def fetch(cfg, job, d):
    if os.path.exists(d + '/info.json') and os.path.exists(d + '/a.wav'): return
    pyz = HOME + '/yt-dlp.pyz'
    def new():       # YouTube changes often: an old yt-dlp stops working
        urllib.request.urlretrieve('https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp', pyz + '.tmp'); os.replace(pyz + '.tmp', pyz)
    fresh = not os.path.exists(pyz) or time.time() - os.path.getmtime(pyz) > 14 * 86400
    if fresh: new()
    for k in (0, 1):
        r = subprocess.run([sys.executable, HERE + '/fetch.py', pyz, job['vid'], SUBS[job['course']], str(cfg.get('account', '2')), cfg['node'], d], capture_output=True, text=True, timeout=1800)
        if r.returncode == 0: return
        log(r.stderr[-1500:]); m = re.search(r'^ERR (\w+)', r.stderr, re.M)
        if m: raise Stop(WHY.get(m[1], m[1]))
        if k == 0 and not fresh: new()
        elif k == 0: time.sleep(20)
    e = [x for x in r.stderr.splitlines() if 'ERROR' in x]
    raise Stop('YouTube не отдал видео: ' + re.sub(r'\x1b\[[\d;]*m', '', e[-1] if e else r.stderr[-200:])[:220])

def whisper(args, out):
    if os.path.exists(out): return load(out)
    for k in (0, 1):
        r = subprocess.run([sys.executable, HERE + '/hear.py', *map(str, args), out], stderr=subprocess.PIPE, text=True, env=dict(os.environ, MALLOC_ARENA_MAX='2'))
        if r.returncode == 0: return load(out)
        log('whisper', r.returncode, r.stderr[-600:]); time.sleep(30)
    raise Stop('Whisper не хватило памяти' if r.returncode in (-9, 137) else 'Whisper остановился: ' + r.stderr.strip()[-150:])

def lessons_cut(S):
    """phrases → lessons of 8–12, a new one where a topic begins"""
    out = [[]]
    for s in S:
        if len(out[-1]) >= 12 or (len(out[-1]) >= 8 and s['topic']): out.append([])
        out[-1].append(s)
    if len(out) > 1 and len(out[-1]) < 5: last = out.pop(); out[-1] += last
    return out

def no_repeats(S):
    """videos for beginners say a phrase two or three times: it stays once, where it is heard best"""
    key = lambda s: ' '.join(re.findall(r'\w+', s['t'].lower())); best = {}
    for s in S:
        k = key(s); q = (not s['doubt'], not s.get('edge'), s['hit'] + s['again'])
        if k not in best or q > best[k][0]: best[k] = (q, s)
    keep = {id(s) for _, s in best.values()}; topic = False; out = []
    for s in S:
        topic = topic or s['topic']
        if id(s) in keep: out.append(dict(s, topic=topic)); topic = False
    return out

def short(t, n): return t if len(t) <= n else t[:n - 1].rstrip() + '…'
def title_of(channel, name):
    """«Channel — name»; of «Name | tags for the search | …» as many parts as make it recognisable"""
    if name.lower().startswith(channel.lower()) and len(name) > len(channel) + 5: name = name[len(channel):].lstrip(' :|–—-')      # the channel says its name twice
    p = [x.strip() for x in name.split('|') if x.strip()] or [name]; n = p.pop(0)
    while p and len(n) < 30: n += ' | ' + p.pop(0)
    return short(' '.join(f'{channel} — {n}'.split()), 80)

def fit(title, tail): return title + tail if len(title + tail) <= 80 else title[:80 - len(tail) - 1].rstrip() + '…' + tail

def work(cfg, site, job):
    import times, ask
    course, lang, nts = job['course'], WHISPER[job['course']], NTS[job['course']]; d = f'{HOME}/jobs/{job["id"]}'; os.makedirs(d, exist_ok=True)
    def wait(msg): site.step('limit', 0); log('Claude waits:', msg); time.sleep(900)
    def cached(name, make):
        p = f'{d}/{name}.json'
        if not os.path.exists(p): save(p, make())
        return load(p)
    # 1. sound, title, subtitles
    site.step('download'); fetch(cfg, job, d); info = load(d + '/info.json')
    channel = (info.get('channel') or info.get('uploader') or 'YouTube').split('|')[0].strip()
    title = title_of(channel, info['title'])
    # 2. what is said
    A = times.sound(d + '/a.wav'); P = times.pieces(A); W = []; langs = []
    for k, (a, b) in enumerate(P):
        site.step('asr', 100 * k / len(P), title=title); r = whisper(['words', d + '/a.wav', lang, a, b], f'{d}/w{k:03d}.json'); W += r['words']; langs.append(r['lang'])
        if k == min(4, len(P) - 1) and not any(l == lang or (lang == 'no' and l == 'nn') for l, _ in langs) and any(p > .8 for _, p in langs): raise Stop('видео на другом языке: ' + ', '.join(sorted({l for l, _ in langs})))
    if len(W) < 20: raise Stop('в видео почти нет речи')
    # 3. Claude: the exact text, in parts of ≈ 700 words cut at pauses
    subs = load(d + '/subs.json') if os.path.exists(d + '/subs.json') else {'lines': [], 'auto': True}
    parts = [[]]
    for i, w in enumerate(W):
        if len(parts[-1]) >= 900 or (len(parts[-1]) >= 600 and w[0] - W[i - 1][1] > .7): parts.append([])
        parts[-1].append(w)
    if len(parts) > 1 and len(parts[-1]) < 60: last = parts.pop(); parts[-1] += last
    S, left, levels = [], [], []
    for k, w in enumerate(parts):
        site.step('text', 100 * k / len(parts)); lo, hi = (w[0][0] if k else 0), (parts[k + 1][0][0] if k + 1 < len(parts) else 1e9)
        lines, cur = [], []
        for i, x in enumerate(w):
            cur.append(x[2] + (' (?)' if x[3] < .5 else ''))
            if i + 1 == len(w) or w[i + 1][0] - x[1] > .7 or x[2][-1:] in '.!?': lines.append(f'[{w[i - len(cur) + 1][0]:.0f}] ' + ' '.join(cur)); cur = []
        sub = '\n'.join(f'[{a:.0f}] {t}' for a, b, t in subs['lines'] if lo <= a < hi)
        sy, p = ask.text_prompt(course, title, '\n'.join(lines), sub, subs['auto'], ' '.join(s['t'] for s in S[-3:]))
        r = cached(f't{k:02d}', lambda: ask.ask(cfg, sy, p, ask.TEXT_SCHEMA, ask.text_check, wait))
        S += r['sentences']; left += r['left_out']; levels.append(r['level'])
    level = max(sorted(set(levels)), key=levels.count)
    # 4. where every phrase is, then the cut pieces are heard again
    raw = []; T = times.align([s['t'] for s in S], W, times.pauses(A), raw); doubts = [dict(tg='', why='пропущено: ' + x['why'], at=x['at']) for x in left]
    last = 0
    for s, t, e in zip(S, T, times.edges([s['t'] for s in S], W, T, raw)):
        s['edge'] = e
        if t: s['a'], s['b'], s['hit'] = t; last = s['b']
        else: doubts.append(dict(tg=s['t'], why='не нашлось место в звуке, фраза не вошла', at=last))
    S = [s for s, t in zip(S, T) if t]
    if len(S) < 4: raise Stop('получилось меньше 4 фраз')
    save(d + '/times.json', [[s['a'], s['b']] for s in S]); G = [[0]]
    for i in range(1, len(S)):
        if sum(S[k]['b'] - S[k]['a'] + 1 for k in G[-1] + [i]) > 27: G.append([])
        G[-1].append(i)
    for k, g in enumerate(G):
        site.step('cuts', 100 * k / len(G)); got = whisper(['cuts', d + '/a.wav', lang, d + '/times.json', g[0], g[-1] + 1], f'{d}/c{k:03d}.json')
        for i, x in zip(g, times.heard([S[i]['t'] for i in g], got)): S[i]['again'] = x
    for s in S:
        s['out'] = s['hit'] < .5 and s['again'] < .4       # heard neither the first nor the second time: not for learners
        if s['out']: doubts.append(dict(tg=s['t'], why='слышно ненадёжно, фраза не вошла', at=s['a'])); continue
        why = [s['doubt']] if s['doubt'] else []
        if s['hit'] < .5: why.append('текст сильно отличается от того, что услышал Whisper')
        if s['again'] < .6: why.append('в вырезанном куске слышно не всё: проверь начало и конец')
        if s['edge']: why.append(s['edge'])
        if why: doubts.append(dict(tg=s['t'], why='; '.join(why), at=s['a']))
    S = no_repeats([s for s in S if not s['out']]); kept = {s['t'] for s in S}
    doubts = [x for x in doubts if x['tg'] not in kept or any(s['t'] == x['tg'] and s['a'] == x['at'] for s in S) or 'не вошла' in x['why']]
    if len(S) < 4: raise Stop('почти все фразы слышно ненадёжно')
    doubts.sort(key=lambda x: x['at']); save(d + '/doubts.json', doubts)
    # 5. Claude: translation, words, notes
    L = lessons_cut(S); out = {n: [] for n in nts}; before = ''
    for k, les in enumerate(L):
        site.step('lessons', 100 * k / len(L)); ph = [s['t'] for s in les]; sy, p = ask.lesson_prompt(course, nts, title, ph, before)
        r = cached(f'l{k:02d}', lambda: ask.ask(cfg, sy, p, ask.lesson_schema(nts), ask.lesson_check(ph, nts), wait)); items = {x['i']: x for x in r['items']}
        for n in nts:
            sent = []
            for i, s in enumerate(les, 1):
                x = items[i]; m = {w['w'].lower(): w[n] for w in x['words']}
                q = dict(tg=s['t'], nt=x['nt'][n], scene=x['scene'], emoji=x['emoji'][:3], words={w: m[w.lower()] for w in ask.uniq(s['t'])}, yt=[job['vid'], s['a'], s['b']])
                if x['note'][n].strip(): q['note'] = x['note'][n]
                if not x['practice']: q['practice'] = False
                sent.append(q)
            out[n].append(dict(level=level, chLevel=level, story=True, sentences=sent))
        before = ' '.join(ph[-2:])
    # 6. to the site
    site.step('upload', 0)
    for no in range(1, 20):             # the title is taken by another video → «… (2)»
        name = title if no == 1 else short(title, 75) + f' ({no})'
        for n in nts:
            for k, le in enumerate(out[n]):
                le['pack'] = fit(name, f' · {LES[n]} {k + 1}/{len(L)}')
                if len(L) > 1: le['chapter'] = dict(title=name, k=k + 1, n=len(L))
        try:
            for n in nts:
                for i in range(0, len(L), 4): site.call('yt-lessons', tries=8, ntLang=n, lessons=out[n][i:i + 4])
            break
        except Taken: log('title taken:', name)
    else: raise Stop('не нашлось свободного названия для главы')
    save(d + '/lessons.json', out)
    site.call('yt-done', tries=8, doubts=doubts[:60]); os.remove(d + '/a.wav'); log('DONE', title, len(L), 'lessons', len(doubts), 'doubts')

def main():
    os.makedirs(HOME, exist_ok=True)
    if '--set-key' in sys.argv:
        import getpass
        c = load(CFG) if os.path.exists(CFG) else {}; c['key'] = getpass.getpass('Ключ с сайта (при вставке не виден): ').strip()
        for k in ('claude', 'node'): c[k] = shutil.which(k) or c.get(k) or sys.exit('нет программы ' + k)
        c.setdefault('url', 'https://europe-central2-lt-quest-9489c.cloudfunctions.net/api'); c.setdefault('account', '2'); c.setdefault('model', 'opus')
        os.umask(0o077); save(CFG, c); Site(c).call('yt-next', wait='check'); print('✅ Ключ подошёл, ноутбук на связи'); return
    lock = open(HOME + '/lock', 'w')
    try: fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except OSError: return
    cfg = load(CFG); site = Site(cfg); job = None
    try: job = site.call('yt-next', **({'wait': 'mem'} if free_mb() < cfg.get('need_mb', NEED_MB) else {}))['job']
    except OSError: return              # no network: next minute
    except Stop as e: log(e); sys.exit(1)
    if not job: return
    log('JOB', job); site.id, site.course = job['id'], job['course']
    try: work(cfg, site, job)
    except Gone: log('removed on the site'); shutil.rmtree(f'{HOME}/jobs/{job["id"]}', ignore_errors=True)
    except Exception as e:
        import traceback; traceback.print_exc()
        try: site.call('yt-status', tries=6, error=str(e) if type(e).__name__ in ('Stop', 'Bad') else f'{type(e).__name__}: {e}')
        except Gone: pass
if __name__ == '__main__': main()
