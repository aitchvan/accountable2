"""Checks each request's session with Supabase, and gives the routes the person behind it."""

import json
import urllib.error
import urllib.request
from collections.abc import Callable
from typing import Annotated

from fastapi import Depends, Header, Request

from backend import config
from backend.errors import NotSignedIn, SignInUnavailable
from backend.services.users import Person, record

# How long to wait for Supabase before saying sign-in can't be checked.
TIMEOUT_SECONDS = 5

Verifier = Callable[[str], Person]


def _display_name(metadata: dict) -> str | None:
    for key in ("display_name", "full_name", "name"):
        value = metadata.get(key)
        if isinstance(value, str) and value.strip():
            return value.strip()
    return None


def supabase_verifier(base_url: str, key: str) -> Verifier:
    """Asks Supabase who a session belongs to. Nothing is cached, so a removed person loses access at once."""

    def verify(token: str) -> Person:
        request = urllib.request.Request(
            f"{base_url}/auth/v1/user", headers={"apikey": key, "Authorization": f"Bearer {token}"}
        )
        try:
            with urllib.request.urlopen(request, timeout=TIMEOUT_SECONDS) as response:
                user = json.load(response)
        except urllib.error.HTTPError as error:
            if error.code in (401, 403):
                raise NotSignedIn() from None
            raise SignInUnavailable() from None
        except (OSError, ValueError):
            raise SignInUnavailable() from None
        return Person(
            id=str(user["id"]),
            email=str(user.get("email") or ""),
            display_name=_display_name(user.get("user_metadata") or {}),
        )

    return verify


def verifier() -> Verifier:
    """The checker for this run. The test account is offered only while the test switch is on."""
    if config.fake_sign_in_on():
        from backend.auth.fake_sign_in import verify

        return verify
    return supabase_verifier(config.supabase_url(), config.supabase_key())


def _token(authorization: str | None) -> str:
    scheme, _, token = (authorization or "").partition(" ")
    if scheme.lower() != "bearer" or not token.strip():
        raise NotSignedIn()
    return token.strip()


def current_user(request: Request, authorization: Annotated[str | None, Header()] = None) -> Person:
    """The person whose session the request carries. Routes that need them take `CurrentUser`."""
    person = request.app.state.verify(_token(authorization))
    record(request.app.state.db, person)
    return person


CurrentUser = Annotated[Person, Depends(current_user)]
