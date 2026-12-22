"""Settings, read from the environment. `.env` is loaded only by the commands that start the app or seed it."""

import os
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ENV_FILE = ROOT / ".env"

# The only settings the app needs. The browser uses the publishable key, never a service key.
REQUIRED = ("DATABASE_URL", "SUPABASE_URL", "SUPABASE_PUBLISHABLE_KEY")


class SettingsError(Exception):
    """A setting is missing or can't be used. The message says which one, in plain words."""


def load_env_file() -> None:
    """Sets each `KEY=value` line of `.env` that isn't already in the environment."""
    if not ENV_FILE.is_file():
        return
    for line in ENV_FILE.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        os.environ.setdefault(key.strip(), value.strip().strip("'\""))


def _setting(name: str) -> str:
    value = os.environ.get(name, "").strip()
    if not value:
        raise SettingsError(f"{name} is missing. Add it to .env, or to the environment, then try again.")
    return value


def database_url() -> str:
    return _setting("DATABASE_URL")


def is_sqlite(url: str) -> bool:
    return url.startswith("sqlite")


def fake_sign_in_on() -> bool:
    """The test sign-in switch. It's off unless set, and the app refuses it with a live database."""
    return os.environ.get("ACCOUNTABLE_TEST_AUTH", "").strip() == "1"


def supabase_url() -> str:
    return _setting("SUPABASE_URL").rstrip("/")


def supabase_key() -> str:
    return _setting("SUPABASE_PUBLISHABLE_KEY")


def api_port() -> int:
    return int(os.environ.get("ACCOUNTABLE_API_PORT") or 8000)


def serve_address() -> tuple[str, int]:
    """Render sets PORT and needs the app on every address. Locally it listens on this computer only."""
    port = os.environ.get("PORT", "").strip()
    if port:
        return "0.0.0.0", int(port)
    return "127.0.0.1", api_port()


def check_for_app() -> str:
    """Everything the app needs to start, checked before anything is opened. Returns the database address."""
    url = database_url()
    if fake_sign_in_on():
        if not is_sqlite(url):
            raise SettingsError(
                "The test sign-in is on, but DATABASE_URL points at a live database. "
                "Turn ACCOUNTABLE_TEST_AUTH off, or point DATABASE_URL at a SQLite file."
            )
    else:
        supabase_url()
        supabase_key()
    return url
