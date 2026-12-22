"""Sign-in on the backend: every route but health refuses a signed-out request, and the person comes from the session."""

import json
import re
import socket
import urllib.error
from email.message import Message

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select

from backend.auth import session
from backend.auth.fake_sign_in import TEST_PERSON, TEST_TOKEN
from backend.db.schema import users
from backend.errors import NotSignedIn, SignInUnavailable
from backend.main import create_app
from backend.services.users import Person


def _api_routes(app):
    """Every route of the app, including those in included routers, which FastAPI keeps one level down."""
    for route in app.routes:
        items = route.original_router.routes if hasattr(route, "original_router") else [route]
        for item in items:
            path = getattr(item, "path", "")
            if path.startswith("/api/") and path != "/api/health":
                for method in sorted(item.methods or ()):
                    yield method, re.sub(r"\{[^}]+\}", "1", path)


def test_every_route_but_health_refuses_a_signed_out_request(signed_out):
    routes = list(_api_routes(signed_out.app))
    assert len(routes) > 20  # the list comes from the app itself, so a new route is covered too
    for method, path in routes:
        response = signed_out.request(method, path, json={})
        assert response.status_code == 401, (method, path)
        assert response.json() == {"message": "Sign in to continue."}


def test_health_needs_no_session(signed_out):
    assert signed_out.get("/api/health").json() == {"ok": True}


@pytest.mark.parametrize("header", ["", "Bearer", "Bearer ", "Basic accountable-test-session", "Bearer nobody"])
def test_a_bad_or_missing_token_gets_401(signed_out, header):
    response = signed_out.get("/api/organizations", headers={"Authorization": header} if header else {})
    assert response.status_code == 401


def test_the_api_publishes_no_reference(api):
    assert api.get("/api/docs").status_code == 404
    assert api.get("/api/openapi.json").status_code == 404


def test_signing_in_creates_the_person(api, db):
    assert api.get("/api/organizations").status_code == 200
    with db.read() as conn:
        row = conn.execute(select(users)).mappings().one()
    assert (row["id"], row["email"], row["display_name"]) == (
        TEST_PERSON.id,
        TEST_PERSON.email,
        TEST_PERSON.display_name,
    )


def test_a_changed_name_is_updated_on_the_next_request(api, db, monkeypatch):
    api.app.state.verify = lambda token: Person(TEST_PERSON.id, TEST_PERSON.email, "Renamed Person")
    api.get("/api/organizations")
    with db.read() as conn:
        assert conn.scalar(select(users.c.display_name)) == "Renamed Person"


def test_an_unchanged_request_writes_nothing(api, monkeypatch):
    api.get("/api/organizations")
    writes = []
    real_write = type(api.app.state.db).write

    def counting_write(self):
        writes.append(1)
        return real_write(self)

    monkeypatch.setattr(type(api.app.state.db), "write", counting_write)
    for _ in range(3):
        assert api.get("/api/organizations").status_code == 200
    assert writes == []


def test_no_request_reaches_supabase_with_the_test_account(database_path, monkeypatch):
    """A developer's .env can't reach the tests: the test account needs no network, even with real-looking settings."""
    monkeypatch.setenv("SUPABASE_URL", "https://not-a-real-project.supabase.co")
    monkeypatch.setenv("SUPABASE_PUBLISHABLE_KEY", "sb_publishable_not_real")

    def no_network(*_args, **_kwargs):
        raise AssertionError("a test reached the network")

    monkeypatch.setattr(socket, "getaddrinfo", no_network)
    monkeypatch.setattr(session.urllib.request, "urlopen", no_network)
    app = create_app(database_path)
    with TestClient(app, base_url="http://127.0.0.1", headers={"Authorization": f"Bearer {TEST_TOKEN}"}) as client:
        assert client.get("/api/organizations").status_code == 200
    app.state.db.close()


class FakeResponse:
    def __init__(self, body: dict | None):
        self._body = json.dumps(body or {}).encode()

    def __enter__(self):
        return self

    def __exit__(self, *_exc):
        return False

    def read(self):
        return self._body


def _supabase(monkeypatch, *, body=None, error=None, seen=None):
    def urlopen(request, timeout):
        if seen is not None:
            seen.append((request.full_url, dict(request.header_items()), timeout))
        if error:
            raise error
        return FakeResponse(body)

    monkeypatch.setattr(session.urllib.request, "urlopen", urlopen)
    return session.supabase_verifier("https://abc.supabase.co", "sb_publishable_test")


def test_the_person_comes_from_supabase(monkeypatch):
    seen = []
    verify = _supabase(
        monkeypatch,
        body={"id": "u-1", "email": "ana@example.com", "user_metadata": {"display_name": "Ana Lee"}},
        seen=seen,
    )
    assert verify("token-1") == Person("u-1", "ana@example.com", "Ana Lee")
    url, headers, timeout = seen[0]
    assert url == "https://abc.supabase.co/auth/v1/user"
    assert headers["Authorization"] == "Bearer token-1"
    assert headers["Apikey"] == "sb_publishable_test"
    assert timeout == session.TIMEOUT_SECONDS


@pytest.mark.parametrize(
    "metadata, expected",
    [
        ({"full_name": "Ben Ortiz"}, "Ben Ortiz"),
        ({"name": " Cara "}, "Cara"),
        ({}, None),
        ({"display_name": " "}, None),
    ],
)
def test_the_display_name_falls_back_in_turn(monkeypatch, metadata, expected):
    verify = _supabase(monkeypatch, body={"id": "u", "email": "x@example.com", "user_metadata": metadata})
    assert verify("t").display_name == expected


def test_no_display_name_shows_the_email(monkeypatch):
    verify = _supabase(monkeypatch, body={"id": "u", "email": "dana@example.com"})
    assert verify("t").name == "dana@example.com"


def test_a_session_Supabase_refuses_is_not_signed_in(monkeypatch):
    error = urllib.error.HTTPError("https://abc.supabase.co", 401, "Unauthorized", Message(), None)
    with pytest.raises(NotSignedIn):
        _supabase(monkeypatch, error=error)("t")


def test_an_unreachable_supabase_is_not_taken_for_a_refusal(monkeypatch):
    with pytest.raises(SignInUnavailable):
        _supabase(monkeypatch, error=urllib.error.URLError("no route"))("t")
    server_error = urllib.error.HTTPError("https://abc.supabase.co", 500, "Oops", Message(), None)
    with pytest.raises(SignInUnavailable):
        _supabase(monkeypatch, error=server_error)("t")


def test_an_unreachable_supabase_answers_503(api):
    def unreachable(_token):
        raise SignInUnavailable()

    api.app.state.verify = unreachable
    response = api.get("/api/organizations")
    assert response.status_code == 503
    assert "internet connection" in response.json()["message"]
