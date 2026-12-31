"""Keeps imported code in PostgreSQL, for hosts whose disk is emptied at every restart.

Used when DATABASE_URL is set. Otherwise the folders on disk are all there is.
"""
import io
import tarfile
import threading
from typing import Dict, List, Optional, Tuple

MAX_PACKED_BYTES = 10 * 1024 * 1024  # for one project
MAX_TOTAL_BYTES = 700 * 1024 * 1024  # for everyone, below the 1 GB of a free database

TABLE = """
CREATE TABLE IF NOT EXISTS imported_projects (
    owner       text NOT NULL,
    slug        text NOT NULL,
    name        text NOT NULL,
    description text NOT NULL,
    version     bigint GENERATED ALWAYS AS IDENTITY,
    packed      bytea NOT NULL,
    PRIMARY KEY (owner, slug)
)"""


class StoreFull(Exception):
    """The message is for the user."""


def pack(files: Dict[str, bytes]) -> bytes:
    buffer = io.BytesIO()
    with tarfile.open(fileobj=buffer, mode="w:gz") as archive:
        for name, content in files.items():
            info = tarfile.TarInfo(name)
            info.size = len(content)
            archive.addfile(info, io.BytesIO(content))
    return buffer.getvalue()


class ProjectStore:
    def __init__(self, url: str):
        self.url = url
        self.ready = False
        self.lock = threading.Lock()

    def connect(self):
        import psycopg  # only needed with a database

        # Pooled databases do not support prepared statements
        connection = psycopg.connect(self.url, connect_timeout=15, prepare_threshold=None)
        with self.lock:
            if not self.ready:
                connection.execute(TABLE)
                connection.commit()
                self.ready = True
        return connection

    def save(self, owner: str, slug: str, name: str, description: str, files: Dict[str, bytes], max_projects: int) -> int:
        packed = pack(files)
        if len(packed) > MAX_PACKED_BYTES:
            raise StoreFull("This project is too large to keep online (limit: 10 MB compressed). Leave out images and other large files.")
        with self.connect() as db:
            db.execute("SELECT pg_advisory_xact_lock(hashtext(%s))", (owner,))  # one import at a time for each account
            others, = db.execute("SELECT count(*) FROM imported_projects WHERE owner = %s AND slug <> %s", (owner, slug)).fetchone()
            if others >= max_projects:
                raise StoreFull(f"You can keep {max_projects} projects. Delete one you no longer need first.")
            used, = db.execute("SELECT coalesce(sum(octet_length(packed)), 0) FROM imported_projects").fetchone()
            if used + len(packed) > MAX_TOTAL_BYTES:
                raise StoreFull("This server has no room for more projects right now.")
            db.execute("DELETE FROM imported_projects WHERE owner = %s AND slug = %s", (owner, slug))
            version, = db.execute(
                "INSERT INTO imported_projects (owner, slug, name, description, packed) VALUES (%s, %s, %s, %s, %s) RETURNING version",
                (owner, slug, name, description, packed)).fetchone()
            return version

    def version(self, owner: str, slug: str) -> Optional[int]:
        with self.connect() as db:
            row = db.execute("SELECT version FROM imported_projects WHERE owner = %s AND slug = %s", (owner, slug)).fetchone()
            return row[0] if row else None

    def fetch(self, owner: str, slug: str) -> Optional[Tuple[int, str, bytes]]:
        """Version, name and packed files."""
        with self.connect() as db:
            return db.execute("SELECT version, name, packed FROM imported_projects WHERE owner = %s AND slug = %s", (owner, slug)).fetchone()

    def projects(self, owner: str) -> List[dict]:
        with self.connect() as db:
            rows = db.execute("SELECT slug, name, description FROM imported_projects WHERE owner = %s ORDER BY slug", (owner,)).fetchall()
            return [{"slug": slug, "name": name, "description": description} for slug, name, description in rows]

    def delete(self, owner: str, slug: str):
        with self.connect() as db:
            db.execute("DELETE FROM imported_projects WHERE owner = %s AND slug = %s", (owner, slug))
