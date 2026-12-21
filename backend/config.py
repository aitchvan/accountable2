"""Settings, which tests override with environment variables."""

import os
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def database_path() -> Path:
    return Path(os.environ.get("ACCOUNTABLE_DB") or ROOT / "data" / "accountable.db")


def api_port() -> int:
    return int(os.environ.get("ACCOUNTABLE_API_PORT") or 8000)
