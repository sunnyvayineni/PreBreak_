"""End-to-end checks on the bundled ShopSphere project and the HTTP API."""
import io
import os
import subprocess
import sys
import tarfile
import time
import zipfile

import jwt
import pytest
from fastapi.testclient import TestClient

import main
from graph.graph_builder import GraphBuilder
from impact.impact_engine import ImpactEngine

DEMO = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "demo-project"))


def login(email):
    token = jwt.encode({"sub": email, "exp": time.time() + 60}, main.JWT_SECRET, algorithm="HS512")
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
def client(tmp_path, monkeypatch):
    monkeypatch.setattr(main, "WORKSPACES_DIR", str(tmp_path))
    monkeypatch.setattr(main, "demo_project_path", lambda: DEMO)
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    main.SCANS.clear()
    return TestClient(main.app, headers=login("me@x.io"))


def make_zip(files):
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as z:
        for name, text in files.items():
            z.writestr(name, text)
    return buf.getvalue()


def upload(client, data, filename="app.zip", name="My App"):
    return client.post("/upload-and-analyze", files={"file": (filename, data)}, data={"project_name": name})


def graph_of(tmp_path, files):
    for name, text in files.items():
        p = tmp_path / name
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(text)
    g, nodes, edges = GraphBuilder().build_graph(str(tmp_path))
    return g, {n.id: n for n in nodes}, {(e.source.split("#")[-1], e.target.split("#")[-1]) for e in edges}


def test_demo_endpoints_and_full_ripple():
    g, nodes, _ = GraphBuilder().build_graph(DEMO)
    labels = {n.label for n in nodes}
    assert {"POST /api/v1/orders/checkout", "GET /api/v1/orders/{orderId}"} <= labels
    assert "<CheckoutButton />" in labels
    impact = ImpactEngine.analyze_impact(g, {n.id: n for n in nodes}, "OrderService")
    assert {"OrderController", "OrderServiceTest"} == {n.label for n in impact.direct_dependents}
    assert "<CheckoutButton />" in {n.label for n in impact.affected_frontend_components}


def test_demo_planted_flaws_are_found(client):
    titles = " ".join(f["title"] for f in client.get("/project/shopsphere-demo").json()["findings"])
    assert "Live Payment API Key" in titles
    assert "N+1" in titles


def test_js_imports_link_components(tmp_path):
    _, _, edges = graph_of(tmp_path, {
        "src/components/Header.tsx": "export const Header = () => <h1/>;\n",
        "src/lib/api.ts": "export async function load() { return fetch('/api/x'); }\n",
        "src/app/page.tsx": "import { Header } from '@/components/Header';\nimport { load } from '../lib/api';\n"
                            "export default function Page() {\n  load();\n  return <Header />;\n}\n",
    })
    assert ("Page", "Header") in edges
    assert ("Page", "load") in edges


def test_python_imports_link_definitions(tmp_path):
    _, _, edges = graph_of(tmp_path, {
        "app/repo.py": "class Repo:\n    pass\n",
        "app/service.py": "from .repo import Repo\n\ndef run():\n    return Repo()\n",
    })
    assert ("run", "Repo") in edges


def test_similar_endpoints_are_not_confused():
    same = GraphBuilder._same_endpoint
    assert same("http://localhost:8080/api/orders/${id}?x=1", "/orders/{orderId}")
    assert not same("/api/users/1", "/orders/{id}")
    assert not same("/auth/oauth/${provider}", "/assistant")


def test_unknown_project_never_returns_demo_data(client):
    assert client.get("/project/not-imported").status_code == 404
    assert client.post("/impact-analysis", json={"project_id": "not-imported", "component_id": "OrderService"}).status_code == 404
    assert client.post("/assistant", json={"project_id": "not-imported", "prompt": "hi"}).status_code == 404


def test_upload_survives_engine_restart(client):
    r = upload(client, make_zip({"app/Billing.java": "public class Billing { }"}))
    assert r.status_code == 200 and r.json()["project_id"] == "my-app"
    main.SCANS.clear()
    assert [p["name"] for p in client.get("/projects").json()] == ["My App"]
    assert [n["label"] for n in client.get("/project/my-app").json()["nodes"]] == ["Billing"]


def test_tarball_upload(client):
    buf = io.BytesIO()
    with tarfile.open(fileobj=buf, mode="w:gz") as t:
        t.add(DEMO, arcname="demo")
    r = upload(client, buf.getvalue(), "demo.tar.gz")
    assert r.status_code == 200 and r.json()["total_components"] > 10


@pytest.mark.parametrize("member", ["../evil.py", "../my-app-evil/x.py", "/etc/evil.py"])
def test_path_traversal_is_rejected(client, tmp_path, member):
    assert upload(client, make_zip({member: "x = 1"})).status_code == 400
    assert not list(tmp_path.rglob("*.py"))


def test_bad_archive_and_bad_github_url(client):
    assert upload(client, b"not an archive").status_code == 400
    assert client.post("/import-github", json={"repository_url": "https://evil.com/a/b"}).status_code == 400


def test_assistant_answers_about_the_active_project(client):
    upload(client, make_zip({
        "Billing.java": "public class Billing { }",
        "Invoice.java": "public class Invoice { private Billing billing; }"}))
    body = client.post("/assistant", json={"project_id": "my-app", "prompt": "What breaks if I change Billing?"}).json()["response"]
    assert "Invoice" in body
    assert "ShopSphere" not in body and "OrderService" not in body


def test_projects_are_private(client):
    upload(client, make_zip({"Billing.java": "public class Billing { }"}))
    other = TestClient(main.app, headers=login("someone@else.io"))
    visitor = TestClient(main.app)
    assert client.get("/project/my-app").status_code == 200
    assert other.get("/project/my-app").status_code == 404
    assert other.get("/projects").json() == []
    other.delete("/project/my-app")
    assert client.get("/project/my-app").status_code == 200
    assert other.get("/project/my-app/file", params={"path": "Billing.java"}).status_code == 404
    assert visitor.get("/project/my-app").status_code == 401
    assert visitor.get("/project/shopsphere-demo").status_code == 200
    assert visitor.post("/upload-and-analyze", files={"file": ("a.zip", b"x")}).status_code == 401
    assert client.get("/project/my-app", headers={"Authorization": "Bearer forged"}).status_code == 401
    assert client.post("/analyze", json={"project_id": "x", "project_path": "/etc"}).status_code == 403


def test_file_viewer_stays_inside_the_project(client):
    upload(client, make_zip({"src/a.py": "x = 1\n"}))
    assert client.get("/project/my-app/files").json() == ["a.py"]
    assert client.get("/project/my-app/file", params={"path": "a.py"}).json()["source"] == "x = 1\n"
    for path in ("../../../../etc/passwd", "/etc/passwd", ""):
        assert client.get("/project/my-app/file", params={"path": path}).status_code == 404


SERVICE = """public class Ledger {
    public void post(int amount) {
    }
}
"""
CONTROLLER = """@RestController
@RequestMapping("/invoices")
public class InvoiceController {
    private final Ledger ledger;
    @PostMapping("/pay")
    public Receipt pay(@RequestBody Payment payment) { ledger.post(1); return null; }
}
"""
PAYMENT = """public class Payment {
    private Integer amount;
}
"""
RECEIPT = """public class Receipt {
    private String number;
}
"""
BASE = {"Ledger.java": SERVICE, "InvoiceController.java": CONTROLLER, "Payment.java": PAYMENT, "Receipt.java": RECEIPT,
        "Pay.tsx": "export function Pay() { return <a onClick={() => fetch('/api/invoices/pay', { method: 'POST' })}/>; }\n"}


def diff_of(tmp_path, before, after):
    """A real `git diff` between two versions, and the repository holding them."""
    repo = tmp_path / "repo"
    repo.mkdir()
    git = lambda *a: subprocess.run(["git", "-c", "user.name=t", "-c", "user.email=t@t", *a], cwd=repo, check=True, capture_output=True, text=True).stdout
    git("init", "-q", "-b", "main")
    for files, message in ((before, "one"), (after, "two")):
        for old in (p for p in repo.iterdir() if p.is_file()):
            old.unlink()
        for name, text in files.items():
            (repo / name).write_text(text)
        git("add", "-A")
        git("commit", "-qm", message)
    return git("diff", "HEAD~1", "HEAD"), repo


def review_of(client, tmp_path, changes):
    diff, _ = diff_of(tmp_path, BASE, {k: v for k, v in {**BASE, **changes}.items() if v is not None})
    upload(client, make_zip(BASE))
    r = client.post("/project/my-app/review", json={"diff": diff})
    assert r.status_code == 200, r.text
    return r.json()


def test_review_finds_callers_of_a_changed_signature(client, tmp_path):
    r = review_of(client, tmp_path, {"Ledger.java": SERVICE.replace("int amount", "int amount, String currency")})
    assert r["verdict"] == "BLOCK"
    assert any("InvoiceController.java:6" in b and "`post`" in b for b in r["breaking_changes"])
    assert [n["label"] for n in r["affected_apis"]] == ["POST /invoices/pay"]
    assert [n["label"] for n in r["affected_frontend_components"]] == ["<Pay />"]


def test_review_accepts_a_signature_change_with_updated_callers(client, tmp_path):
    r = review_of(client, tmp_path, {"Ledger.java": SERVICE.replace("int amount", "int amount, String currency"),
                                     "InvoiceController.java": CONTROLLER.replace("post(1)", 'post(1, "INR")')})
    assert r["breaking_changes"] == []
    assert r["verdict"] == "REVIEW"  # nothing tests it


@pytest.mark.parametrize("change,expected", [
    ({"Payment.java": PAYMENT.replace("private Integer", "@NotNull private String currency;\n    private Integer")}, "`Payment.currency` was added and is required"),
    ({"Payment.java": PAYMENT.replace("Integer", "String")}, "`Payment.amount` changed from"),
    ({"Receipt.java": RECEIPT.replace("    private String number;\n", "")}, "`Receipt.number` was removed"),
    ({"InvoiceController.java": CONTROLLER.replace("/pay", "/charge")}, "Endpoint was removed"),
    ({"Ledger.java": None}, "`Ledger`, which no longer exists"),
])
def test_review_finds_contract_breaks(client, tmp_path, change, expected):
    r = review_of(client, tmp_path, change)
    assert r["verdict"] == "BLOCK"
    assert any(expected in b for b in r["breaking_changes"]), r["breaking_changes"]


def test_review_accepts_additions(client, tmp_path):
    r = review_of(client, tmp_path, {
        "Receipt.java": RECEIPT.replace("}", "    private String date;\n}"),
        "Refund.java": "public class Refund { }\n"})
    assert r["breaking_changes"] == []
    assert {f["path"]: f["status"] for f in r["changed_files"]} == {"Receipt.java": "modified", "Refund.java": "added"}


def test_review_rejects_unusable_diffs(client):
    upload(client, make_zip(BASE))
    for diff in ("", "hello", "--- a/Nope.java\n+++ b/Nope.java\n@@ -1 +1 @@\n-a\n+b\n",
                 "--- /dev/null\n+++ b/../../evil.py\n@@ -0,0 +1 @@\n+x\n"):
        assert client.post("/project/my-app/review", json={"diff": diff}).status_code == 400


def test_compare_contracts_with_new_version(client):
    upload(client, make_zip(BASE))
    new = {**BASE, "InvoiceController.java": CONTROLLER.replace("@RequestBody Payment payment", "@RequestBody Payment payment, @RequestParam String region")}
    r = client.post("/project/my-app/contracts/compare", files={"file": ("new.zip", make_zip(new))}).json()
    assert r[0]["status"] == "BREAKING" and "`region` was added and is required" in r[0]["changes"][0]["message"]
    assert [c["label"] for c in r[0]["callers"]] == ["<Pay />"]


@pytest.mark.parametrize("sql,risk,reference", [
    ("ALTER TABLE orders DROP COLUMN total_amount;", "CRITICAL", "Order.totalAmount"),
    ("ALTER TABLE orders RENAME COLUMN status TO state", "CRITICAL", "Order.status"),
    ("DROP TABLE IF EXISTS orders", "CRITICAL", "mapped to `orders`"),
    ("ALTER TABLE public.\"orders\" ADD COLUMN x INT NOT NULL", "HIGH", None),
    ("ALTER TABLE orders ADD COLUMN x INT NOT NULL DEFAULT 0", "LOW", None),
    ("CREATE INDEX i ON orders (user_id)", "MEDIUM", None),
    ("CREATE INDEX CONCURRENTLY i ON orders (user_id)", "LOW", None),
    ("DELETE FROM orders", "CRITICAL", None),
    ("DELETE FROM orders WHERE id = 1", "LOW", None),
    ("INSERT INTO notes VALUES ('DROP TABLE orders;')", "LOW", None),
])
def test_migration_rules(client, sql, risk, reference):
    r = client.post("/project/shopsphere-demo/migrations/check", json={"sql": sql}).json()
    assert [s["risk"] for s in r] == [risk]
    if reference:
        assert any(reference in c for c in r[0]["code_references"])


def test_command_line(tmp_path):
    _, repo = diff_of(tmp_path, BASE, {**BASE, "Ledger.java": SERVICE.replace("int amount", "")})
    cli = os.path.join(os.path.dirname(__file__), "..", "cli.py")
    run = lambda *a: subprocess.run([sys.executable, cli, "--repo", str(repo), *a], capture_output=True, text=True)
    r = run("--base", "HEAD~1")
    assert r.returncode == 1 and "InvoiceController.java:6" in r.stdout
    assert run("--base", "HEAD~1", "--fail-on", "never").returncode == 0
    assert run("--base", "no-such-branch").returncode == 2


def test_ai_failure_keeps_the_grounded_answer(client, monkeypatch):
    def refuse(*_):
        raise main.ProviderError("OpenAI refused the request (401): bad key")
    monkeypatch.setattr(main, "complete", refuse)
    r = client.post("/assistant", json={"project_id": "shopsphere-demo", "prompt": "What breaks if I change OrderService?",
                                        "provider": "openai", "api_key": "k"}).json()
    assert "OrderController" in r["response"]
    assert any("401" in e for e in r["grounded_evidence"])


def test_flask_routes(tmp_path):
    _, nodes, _ = graph_of(tmp_path, {"app.py": "@app.route('/orders/<int:id>', methods=['DELETE'])\ndef drop(id):\n    pass\n"})
    assert "DELETE /orders/<int:id>" in {n.label for n in nodes.values()}


def test_projects_are_limited_for_each_account(client, monkeypatch):
    monkeypatch.setattr(main, "MAX_PROJECTS", 2)
    code = make_zip({"a.py": "def f():\n    pass\n"})
    assert [upload(client, code, name=n).status_code for n in ("one", "two", "three")] == [200, 200, 409]
    assert upload(client, code, name="two").status_code == 200  # updating one is still possible
    other = TestClient(main.app, headers=login("other@x.io"))
    assert upload(other, code, name="three").status_code == 200
    assert client.delete("/project/one").status_code == 200
    assert upload(client, code, name="three").status_code == 200


def test_imports_stop_before_the_disk_is_full(client, monkeypatch):
    monkeypatch.setattr(main, "MIN_FREE_DISK", 10 ** 18)
    assert upload(client, make_zip({"a.py": "x = 1\n"})).status_code == 507


def test_login_key_matches_the_backend():
    # DatabaseUrlTests.java expects this value too
    key = "b63c9ab463b8d4e5a07f8b30d46ad46089882343fdbbbd431df3be8fc19f67d9"
    assert main.login_key("postgresql://me:p%40ss+1@db-pooler.example.com/main?sslmode=require") == key
    assert main.login_key("postgres://me:p%40ss+1@db.example.com/main") == key
    assert main.login_key("") == main.login_key("postgresql://localhost/db") == ""
