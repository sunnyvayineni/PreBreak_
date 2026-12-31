"""Imported code in PostgreSQL. Runs when TEST_DATABASE_URL names a database to use."""
import os
import shutil
from concurrent.futures import ThreadPoolExecutor

import psycopg
import pytest
from fastapi.testclient import TestClient

import main
from core import store
from tests.test_engine import login, make_zip, upload

URL = os.getenv("TEST_DATABASE_URL")
pytestmark = pytest.mark.skipif(not URL, reason="needs TEST_DATABASE_URL")


@pytest.fixture
def client(tmp_path, monkeypatch):
    with psycopg.connect(URL) as db:
        db.execute("DROP TABLE IF EXISTS imported_projects")
    monkeypatch.setattr(main, "WORKSPACES_DIR", str(tmp_path / "work"))
    monkeypatch.setattr(main, "STORE", store.ProjectStore(URL))
    new_server()
    return TestClient(main.app, headers=login("me@x.io"))


def new_server():
    """A restart, or another copy of the server: nothing in memory and an empty disk."""
    main.SCANS.clear()
    main.COPIES.clear()
    shutil.rmtree(main.WORKSPACES_DIR, ignore_errors=True)


CODE = {"app/a.py": "def one():\n    return 1\n", "app/b.py": "from a import one\n\ndef two():\n    return one() + 1\n"}


def test_projects_survive_a_restart(client):
    assert upload(client, make_zip(CODE)).status_code == 200
    new_server()
    assert [p["name"] for p in client.get("/projects").json()] == ["My App"]
    assert client.get("/project/my-app").json()["total_files"] == 2
    assert "return 1" in client.get("/project/my-app/file", params={"path": "a.py"}).json()["source"]


def test_a_newer_import_replaces_an_old_copy(client):
    upload(client, make_zip(CODE))
    # Another server imports a new version. This one still has the old copy.
    files = {name: text.encode() for name, text in {**CODE, "app/c.py": "x = 3\n"}.items()}
    main.STORE.save(main.current_owner(login("me@x.io")["Authorization"], None), "my-app", "My App", "", files, 20)
    assert client.get("/project/my-app").json()["total_files"] == 3


def test_others_see_nothing(client):
    upload(client, make_zip(CODE))
    other = TestClient(main.app, headers=login("other@x.io"))
    assert other.get("/projects").json() == []
    assert other.get("/project/my-app").status_code == 404
    other.delete("/project/my-app")
    assert client.get("/project/my-app").status_code == 200


def test_deleted_projects_are_gone(client):
    upload(client, make_zip(CODE))
    client.delete("/project/my-app")
    new_server()
    assert client.get("/projects").json() == []
    assert client.get("/project/my-app").status_code == 404


def test_many_requests_at_once_after_a_restart(client):
    upload(client, make_zip(CODE))
    new_server()
    with ThreadPoolExecutor(8) as pool:
        paths = ["/project/my-app", "/project/my-app/files", "/project/my-app/contracts"] * 6
        assert {r.status_code for r in pool.map(client.get, paths)} == {200}


def test_limits(client, monkeypatch):
    monkeypatch.setattr(main, "MAX_PROJECTS", 1)
    upload(client, make_zip(CODE))
    assert upload(client, make_zip(CODE)).status_code == 200  # the same one again
    full = upload(client, make_zip(CODE), name="Second")
    assert full.status_code == 409 and "You can keep 1" in full.json()["detail"]
    monkeypatch.setattr(store, "MAX_PACKED_BYTES", 10)
    assert upload(client, make_zip(CODE)).status_code == 409
    assert client.get("/project/my-app").json()["total_files"] == 2  # the stored version is untouched


def test_little_disk_space_clears_the_copies(client, monkeypatch):
    upload(client, make_zip(CODE), name="One")
    monkeypatch.setattr(main, "MIN_FREE_DISK_FOR_COPIES", 10**18)
    assert upload(client, make_zip(CODE), name="Two").status_code == 200
    assert client.get("/project/one").json()["total_files"] == 2


def test_made_up_project_names_never_reach_the_disk(client, monkeypatch):
    """Nothing is really deleted here: the stand-ins only write down what would be."""
    touched = []
    monkeypatch.setattr(main.shutil, "rmtree", lambda path, **_: touched.append(path))
    monkeypatch.setattr(main.os, "remove", touched.append)
    monkeypatch.setattr(main, "write_files", lambda files, folder: touched.append(folder))
    for name in ("../../elsewhere", "a/../../b", "..", "A Name"):
        with pytest.raises(main.HTTPException):
            main.load(name, "owner")
        with pytest.raises(ValueError):
            main.forget_copy("owner", name)
    assert touched == []


def test_unsafe_paths_are_not_stored(client):
    assert upload(client, make_zip({"../../evil.py": "x = 1"})).status_code == 400
    assert client.get("/projects").json() == []
