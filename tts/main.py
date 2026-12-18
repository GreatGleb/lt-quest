# LT Quest — the voice server (Firebase codebase "tts", Python). Everything is in engine.py; see README.md here.
from firebase_functions import https_fn, options

import engine


@https_fn.on_request(region="europe-central2", memory=options.MemoryOption.GB_2, cpu=1, timeout_sec=60,
                     min_instances=0, max_instances=3, concurrency=8)
def tts(req: https_fn.Request) -> https_fn.Response:
    return engine.handle(req)
