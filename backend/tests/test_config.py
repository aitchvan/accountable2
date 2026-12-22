"""Settings: what's missing, the test switch, and Postgres addresses. None of these tests connects to a database."""

import pytest

from backend import config
from backend.db.connection import _driver_url

SUPABASE = "postgresql://postgres.abc:secret@aws-0-eu.pooler.supabase.com:5432/postgres"


@pytest.fixture
def clean(monkeypatch):
    for name in ("DATABASE_URL", "SUPABASE_URL", "SUPABASE_PUBLISHABLE_KEY", "ACCOUNTABLE_TEST_AUTH"):
        monkeypatch.delenv(name, raising=False)
    return monkeypatch


def test_a_missing_database_address_is_named(clean):
    with pytest.raises(config.SettingsError, match="DATABASE_URL is missing"):
        config.check_for_app()


def test_missing_supabase_settings_are_named_when_signing_in_for_real(clean):
    clean.setenv("DATABASE_URL", SUPABASE)
    with pytest.raises(config.SettingsError, match="SUPABASE_URL is missing"):
        config.check_for_app()
    clean.setenv("SUPABASE_URL", "https://abc.supabase.co")
    with pytest.raises(config.SettingsError, match="SUPABASE_PUBLISHABLE_KEY is missing"):
        config.check_for_app()


def test_the_test_switch_refuses_a_live_database(clean):
    clean.setenv("ACCOUNTABLE_TEST_AUTH", "1")
    clean.setenv("DATABASE_URL", SUPABASE)
    with pytest.raises(config.SettingsError, match="points at a live database"):
        config.check_for_app()


def test_the_test_switch_is_off_unless_set_to_one(clean):
    assert config.fake_sign_in_on() is False
    clean.setenv("ACCOUNTABLE_TEST_AUTH", "true")
    assert config.fake_sign_in_on() is False
    clean.setenv("ACCOUNTABLE_TEST_AUTH", "1")
    assert config.fake_sign_in_on() is True


def test_the_test_switch_accepts_a_sqlite_file(clean, tmp_path):
    clean.setenv("ACCOUNTABLE_TEST_AUTH", "1")
    clean.setenv("DATABASE_URL", f"sqlite:///{tmp_path.as_posix()}/t.db")
    assert config.check_for_app().startswith("sqlite:///")


def test_a_postgres_address_is_accepted_without_connecting(clean):
    clean.setenv("DATABASE_URL", SUPABASE)
    clean.setenv("SUPABASE_URL", "https://abc.supabase.co/")
    clean.setenv("SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test")
    assert config.check_for_app() == SUPABASE
    assert config.supabase_url() == "https://abc.supabase.co"


def test_postgres_addresses_name_the_psycopg_driver():
    assert _driver_url(SUPABASE).startswith("postgresql+psycopg://postgres.abc")
    assert _driver_url("postgres://u:p@h/db").startswith("postgresql+psycopg://u:p@h/db")
    assert _driver_url("sqlite:///x.db") == "sqlite:///x.db"


def test_env_file_fills_only_what_is_not_set(clean, tmp_path, monkeypatch):
    env = tmp_path / ".env"
    env.write_text("# a comment\nDATABASE_URL=sqlite:///from-file.db\nSUPABASE_URL='https://x.supabase.co'\n\n")
    monkeypatch.setattr(config, "ENV_FILE", env)
    clean.setenv("DATABASE_URL", "sqlite:///from-environment.db")
    config.load_env_file()
    assert config.database_url() == "sqlite:///from-environment.db"
    assert config.supabase_url() == "https://x.supabase.co"
