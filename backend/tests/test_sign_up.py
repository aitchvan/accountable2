"""The app refuses to start while strangers could create their own account (U14). Nothing here calls Supabase."""

import io
import json
import urllib.error

import pytest

from backend import config
from backend.auth import sign_up
from backend.main import create_app

CLOSED = {"disable_signup": True, "external": {"anonymous_users": False, "email": True}}


@pytest.fixture
def supabase(monkeypatch):
    """Signing in for real, against a stand-in that gives these auth settings, or raises this error."""
    monkeypatch.delenv("ACCOUNTABLE_TEST_AUTH")
    monkeypatch.setenv("SUPABASE_URL", "https://abc.supabase.co")
    monkeypatch.setenv("SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test")

    def answer(settings=None, error=None):
        def urlopen(request, timeout):
            assert request.full_url == "https://abc.supabase.co/auth/v1/settings"
            if error:
                raise error
            return io.BytesIO(json.dumps(settings).encode())

        monkeypatch.setattr(sign_up.urllib.request, "urlopen", urlopen)

    return answer


def test_the_app_starts_when_sign_up_is_closed(supabase, database_path):
    supabase(CLOSED)
    create_app(database_path).state.db.close()


@pytest.mark.parametrize(
    "settings",
    [
        CLOSED | {"disable_signup": False},
        CLOSED | {"external": {"anonymous_users": True}},
        {},
    ],
)
def test_the_app_refuses_to_start_unless_both_kinds_are_off(supabase, tmp_path, settings):
    supabase(settings)
    path = tmp_path / "untouched.db"
    with pytest.raises(config.SettingsError, match="Allow new users to sign up"):
        create_app(path)
    assert not path.exists()


def test_the_app_refuses_to_start_when_it_cannot_check(supabase, database_path):
    supabase(error=urllib.error.URLError("no route"))
    with pytest.raises(config.SettingsError, match="can't check that sign-up is turned off"):
        create_app(database_path)
