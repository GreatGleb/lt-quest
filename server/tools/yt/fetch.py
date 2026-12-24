"""usage: fetch.py yt-dlp.pyz VIDEO_ID LANG[,LANG] FIREFOX_ACCOUNT NODE OUT_DIR
→ OUT_DIR/a.wav (16 kHz mono), info.json, subs.json [[from, to, text]…] (may be absent). The last line of stderr «ERR code» = why not.
Signed-in requests go ONLY as the given Google account of Firefox (authuser), anything else stops the program."""
import sys, json, os, glob, subprocess
from urllib.parse import urlsplit
pyz, vid, langs, ACC, node, out = sys.argv[1:7]
sys.path.insert(0, pyz)
import yt_dlp
from yt_dlp.networking import Request
from yt_dlp.utils import update_url_query

class Y(yt_dlp.YoutubeDL):
    def urlopen(self, req):
        if isinstance(req, str): req = Request(req)
        u = urlsplit(req.url)
        if (u.hostname or '').endswith('youtube.com'):
            if u.path.startswith('/youtubei/'):
                if req.headers.get('Authorization') and req.headers.get('X-Goog-AuthUser') != ACC: stop('account')
            else: req.update(url=update_url_query(req.url, {'authuser': ACC}))
        return super().urlopen(req)

def stop(code):
    sys.stderr.write('\nERR ' + code + '\n'); sys.stderr.flush(); os._exit(4)

url = 'https://www.youtube.com/watch?v=' + vid
base = dict(noplaylist=True, cookiesfrombrowser=('firefox',), noprogress=True, quiet=True, js_runtimes={'node': {'path': node}}, outtmpl=out + '/v.%(ext)s')
with Y(dict(base, format='ba')) as y:
    d = y.extract_info(url, download=False)
    if d.get('is_live') or d.get('live_status') == 'is_upcoming': stop('live')
    if (d.get('duration') or 0) > 45 * 60: stop('long')
    if d.get('playable_in_embed') is False: stop('embed')
    for f in glob.glob(out + '/v.*'): os.remove(f)
    y.download([url])
src = [f for f in glob.glob(out + '/v.*') if not f.endswith(('.json3', '.part'))][0]
subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-i', src, '-ac', '1', '-ar', '16000', '-c:a', 'pcm_s16le', out + '/a.wav'], check=True)
json.dump({k: d.get(k) for k in ('id', 'title', 'channel', 'uploader', 'duration', 'language', 'license')}, open(out + '/info.json', 'w'), ensure_ascii=False)
# subtitles are only a help: without them everything goes on
L = langs.split(',')
def pick(have):
    return next((k for l in L for k in sorted(have or {}) if k == l or k.startswith(l + '-')), None)
man, auto = pick(d.get('subtitles')), pick(d.get('automatic_captions'))
if man or auto:
    try:
        with Y(dict(base, skip_download=True, writesubtitles=bool(man), writeautomaticsub=not man, subtitleslangs=[man or auto], subtitlesformat='json3')) as y: y.download([url])
        f = glob.glob(out + '/v.*.json3')[0]; S = []
        for e in json.load(open(f)).get('events', []):
            t = ' '.join(''.join(x.get('utf8', '') for x in e.get('segs') or []).split())
            if t: S.append([e['tStartMs'] / 1000, (e['tStartMs'] + e.get('dDurationMs', 0)) / 1000, t])
        json.dump(dict(auto=not man, lines=S), open(out + '/subs.json', 'w'), ensure_ascii=False)
    except Exception as e: print('no subtitles:', e)
os.remove(src)
