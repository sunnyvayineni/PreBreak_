"""Fails the build when the demo would not work, so the working version stays online."""
import asyncio
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "api"))
from engine import app  # noqa: E402


def call(method, path, query="", body=None):
    sent = []

    async def receive():
        return {"type": "http.request", "body": json.dumps(body).encode() if body else b"", "more_body": False}

    async def send(message):
        sent.append(message)

    scope = {
        "type": "http", "asgi": {"version": "3.0"}, "http_version": "1.1", "method": method, "scheme": "https",
        "path": path, "raw_path": path.encode(), "query_string": query.encode(), "root_path": "",
        "headers": [(b"content-type", b"application/json")], "client": ("test", 1), "server": ("test", 443),
    }
    asyncio.run(app(scope, receive, send))
    text = b"".join(message.get("body", b"") for message in sent)
    return sent[0]["status"], dict(sent[0]["headers"]), json.loads(text)


DEMO = "/api/analysis/project/shopsphere-demo"
status, headers, demo = call("GET", DEMO)
assert status == 200 and len(demo["nodes"]) > 10 and demo["findings"], "the demo project"
assert b"s-maxage" in headers[b"cache-control"], "the copy that Vercel keeps"

# Vercel may pass on only the target of the rewrite in next.config.js
status, _, other = call("GET", "/api/engine", "enginePath=project/shopsphere-demo")
assert status == 200 and len(other["nodes"]) == len(demo["nodes"]), "the rewritten address"

order = next(node["id"] for node in demo["nodes"] if node["label"] == "Order")
status, _, impact = call("POST", "/api/analysis/impact-analysis", body={"project_id": "shopsphere-demo", "component_id": order})
assert status == 200 and impact["direct_dependents"], f"the impact check: {status} {impact}"

status, headers, _ = call("GET", "/api/analysis/projects")
assert status == 401 and b"cache-control" not in headers, "private projects"
print("The demo works.")
