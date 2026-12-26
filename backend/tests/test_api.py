from conftest import png


def register(client, name="ravi", password="s3cret-pass"):
    r = client.post("/api/auth/register", json={"username": name, "password": password})
    assert r.status_code == 201, r.text
    return {"Authorization": f"Bearer {r.json()['token']}"}


def test_passwords_are_hashed_and_login_works(client, engine):
    register(client)
    from sqlmodel import Session, select

    from app.models import User

    with Session(engine) as s:
        u = s.exec(select(User)).one()
        assert u.password_hash != "s3cret-pass" and u.password_hash.startswith("$2")
    assert client.post("/api/auth/login", json={"username": "RAVI", "password": "s3cret-pass"}).status_code == 200
    assert client.post("/api/auth/login", json={"username": "ravi", "password": "wrong-pass"}).status_code == 401


def test_duplicate_and_weak_registration_rejected(client):
    register(client)
    assert client.post("/api/auth/register", json={"username": "ravi", "password": "another-pass"}).status_code == 409
    assert client.post("/api/auth/register", json={"username": "x", "password": "short"}).status_code == 422


def test_endpoints_require_a_token(client):
    assert client.get("/api/emotions/history").status_code == 401
    assert client.get("/api/emotions/history", headers={"Authorization": "Bearer nonsense"}).status_code == 401


def test_analyze_saves_history_and_returns_recommendations(client):
    h = register(client)
    r = client.post("/api/emotions/analyze", headers=h, files={"image": ("f.png", png(200), "image/png")})
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["emotion"] == "happy" and body["face"]["w"] == 40
    assert abs(sum(body["scores"].values()) - 1) < 0.01
    assert {x["kind"] for x in body["recommendations"]} == {"music", "video", "activity"}
    hist = client.get("/api/emotions/history", headers=h).json()
    assert hist["counts"]["happy"] == 1 and len(hist["items"]) == 1


def test_no_face_is_a_clear_422(client):
    h = register(client)
    r = client.post("/api/emotions/analyze", headers=h, files={"image": ("f.png", png(0), "image/png")})
    assert r.status_code == 422 and "face" in r.json()["detail"].lower()


def test_rejects_non_images(client):
    h = register(client)
    assert client.post("/api/emotions/analyze", headers=h, files={"image": ("a.txt", b"hello", "text/plain")}).status_code == 415
    bad = client.post("/api/emotions/analyze", headers=h, files={"image": ("a.png", b"not really a png", "image/png")})
    assert bad.status_code in (400, 422)


def test_history_is_private_to_each_user(client):
    a = register(client, "asha")
    b = register(client, "bala")
    client.post("/api/emotions/analyze", headers=a, files={"image": ("f.png", png(200), "image/png")})
    assert client.get("/api/emotions/history", headers=b).json()["items"] == []


def test_admin_routes_are_protected_and_work(client, admin_token):
    user = register(client)
    assert client.get("/api/admin/recommendations", headers=user).status_code == 403
    h = {"Authorization": f"Bearer {admin_token}"}
    created = client.post(
        "/api/admin/recommendations",
        headers=h,
        json={"emotion": "sad", "kind": "music", "title": "Rainy day", "url": "https://example.com/x"},
    )
    assert created.status_code == 201
    rid = created.json()["id"]
    assert client.put(f"/api/admin/recommendations/{rid}", headers=h, json={"emotion": "sad", "kind": "music", "title": "Renamed"}).json()["title"] == "Renamed"
    assert client.post("/api/admin/recommendations", headers=h, json={"emotion": "bored", "kind": "music", "title": "x"}).status_code == 422
    assert client.delete(f"/api/admin/recommendations/{rid}", headers=h).status_code == 204
    assert client.get("/api/admin/stats", headers=h).json()["users"] == 2
