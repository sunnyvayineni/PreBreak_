"""Runs the analysis engine as a Vercel function, for the online demo.

`npm run vercel-build` copies the engine and the demo project to frontend/engine first.
Docker and ./start.sh do not use this file.
"""
import os
import sys
from urllib.parse import parse_qs, quote

ENGINE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "engine")
sys.path.insert(0, ENGINE)
os.chdir(ENGINE)  # the engine looks for demo-project here

from main import app as engine  # noqa: E402

PREFIX = "/api/analysis"


async def app(scope, receive, send):
    if scope["type"] == "http":
        path = scope["path"]
        if path.startswith(PREFIX):
            path = path[len(PREFIX):] or "/"
        else:  # only the target of the rewrite arrived; next.config.js adds the rest as enginePath
            query = parse_qs(scope["query_string"].decode())
            path = "/" + query.get("enginePath", [""])[0]
        scope = {**scope, "path": path, "raw_path": quote(path).encode()}
    await engine(scope, receive, send)
