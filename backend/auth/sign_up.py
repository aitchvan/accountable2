"""Checks that strangers can't create their own account (U14). Everyone signed in can do everything (U8), so an open
sign-up would give every record to anyone."""

import json
import urllib.request

from backend import config
from backend.auth.session import TIMEOUT_SECONDS

CANT_CHECK = (
    "Accountable can't check that sign-up is turned off in Supabase. "
    "Check your internet connection, SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY, then try again."
)
SIGN_UP_IS_OPEN = (
    "Anyone can create an account in this Supabase project, and would see every record. In Supabase's dashboard, under "
    'Authentication, turn off "Allow new users to sign up" and "Allow anonymous sign-ins", then try again.'
)


def _auth_settings(base_url: str, key: str) -> dict:
    request = urllib.request.Request(f"{base_url}/auth/v1/settings", headers={"apikey": key})
    try:
        with urllib.request.urlopen(request, timeout=TIMEOUT_SECONDS) as response:
            return json.load(response)
    except (OSError, ValueError) as error:
        raise config.SettingsError(CANT_CHECK) from error


def check_sign_up_is_closed() -> None:
    """Refuses to go on unless Supabase says that both kinds of sign-up are off. The test account needs no check."""
    if config.fake_sign_in_on():
        return
    settings = _auth_settings(config.supabase_url(), config.supabase_key())
    sign_up_off = settings.get("disable_signup") is True
    anonymous_off = settings.get("external", {}).get("anonymous_users") is False
    if not (sign_up_off and anonymous_off):
        raise config.SettingsError(SIGN_UP_IS_OPEN)
