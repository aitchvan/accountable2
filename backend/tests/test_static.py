"""The built app is served by the same server as the API (H1), and the API's addresses are never taken by the app."""

import pytest
from fastapi.testclient import TestClient

from backend.auth.fake_sign_in import TEST_TOKEN
from backend.main import create_app


@pytest.fixture
def dist(tmp_path):
    build = tmp_path / "dist"
    (build / "assets").mkdir(parents=True)
    (build / "index.html").write_text("<html>THE APP</html>", encoding="utf-8")
    (build / "assets" / "app.js").write_text("console.log('app')", encoding="utf-8")
    (tmp_path / "secret.txt").write_text("SECRET", encoding="utf-8")
    return build


@pytest.fixture
def site(database_path, dist):
    app = create_app(database_path, frontend=dist)
    with TestClient(app, base_url="http://127.0.0.1", headers={"Authorization": f"Bearer {TEST_TOKEN}"}) as client:
        yield client
    app.state.db.close()


def test_an_address_that_is_not_a_file_opens_the_app(site):
    for address in ["/", "/deals/3", "/contacts", "/nowhere"]:
        response = site.get(address)
        assert response.status_code == 200, address
        assert "THE APP" in response.text


def test_a_file_in_the_build_is_served_as_it_is(site):
    response = site.get("/assets/app.js")
    assert response.status_code == 200
    assert "console.log('app')" in response.text


def test_a_path_cannot_leave_the_build(site):
    response = site.get("/..%2Fsecret.txt")
    assert response.status_code == 200
    assert "SECRET" not in response.text
    assert "THE APP" in response.text


def test_unknown_api_addresses_get_a_json_404_not_the_app(site):
    for address in ["/api/nope", "/api", "/api/deals/999999/nothing"]:
        response = site.get(address)
        assert response.status_code == 404, address
        assert response.headers["content-type"].startswith("application/json"), address
        assert "THE APP" not in response.text


def test_the_api_still_answers_at_its_own_addresses(site):
    assert site.get("/api/health").json() == {"ok": True}
    assert isinstance(site.get("/api/organizations").json(), list)


def test_without_a_build_only_the_api_is_served(database_path, tmp_path):
    app = create_app(database_path, frontend=tmp_path / "missing")
    with TestClient(app, base_url="http://127.0.0.1") as client:
        assert client.get("/api/health").json() == {"ok": True}
        assert client.get("/deals/3").status_code == 404
    app.state.db.close()
