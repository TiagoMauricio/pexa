from fastapi.testclient import TestClient
from sqlmodel import Session

from app.models import User
from app.utils.security import create_access_token


def test_get_me(helpers, client: TestClient, token, user):
    """GET /api/users/me returns current user profile"""
    headers = helpers.get_bearer_headers(token)
    response = client.get("/api/users/me", headers=headers)
    assert response.status_code == 200
    data = response.json()
    assert data["email"] == user["email"]
    assert data["name"] == user["name"]
    assert "id" in data
    assert "created_at" in data
    assert "password_hash" not in data


def test_get_me_unauthenticated(client: TestClient):
    """GET /api/users/me returns 401 without token"""
    response = client.get("/api/users/me")
    assert response.status_code == 401


def test_update_me_name(helpers, client: TestClient, token):
    """PATCH /api/users/me updates the user's name"""
    headers = helpers.get_bearer_headers(token)
    response = client.patch("/api/users/me", headers=headers, json={"name": "Updated Name"})
    assert response.status_code == 200
    assert response.json()["name"] == "Updated Name"


def test_update_me_email(helpers, client: TestClient, token):
    """PATCH /api/users/me updates the user's email"""
    headers = helpers.get_bearer_headers(token)
    response = client.patch("/api/users/me", headers=headers, json={"email": "updated@fixture.com"})
    assert response.status_code == 200
    assert response.json()["email"] == "updated@fixture.com"

    # Restore original email for other tests using the module-scoped user fixture
    restored = client.patch("/api/users/me", headers=headers, json={"email": "user@fixture.com"})
    assert restored.status_code == 200


def test_update_me_duplicate_email(helpers, client: TestClient, token, second_user):
    """PATCH /api/users/me rejects an email already used by another user"""
    headers = helpers.get_bearer_headers(token)
    response = client.patch("/api/users/me", headers=headers, json={"email": second_user["email"]})
    assert response.status_code == 400


def test_update_me_does_not_allow_password_change(helpers, client: TestClient, token):
    """PATCH /api/users/me rejects password fields; passwords change via change-password"""
    headers = helpers.get_bearer_headers(token)
    response = client.patch("/api/users/me", headers=headers, json={"password": "newpassword123"})
    assert response.status_code == 422


def test_change_password_success(helpers, client: TestClient):
    """POST /api/users/me/change-password changes the password and revokes refresh tokens"""
    user_data = {
        "email": "passwordchange@fixture.com",
        "name": "Password Change User",
        "password": "oldpassword123",
    }
    registered = client.post("/api/auth/register", json=user_data)
    assert registered.status_code == 201

    login_response = client.post(
        "/api/auth/login",
        data={"username": user_data["email"], "password": "oldpassword123"},
    )
    assert login_response.status_code == 200
    old_refresh_token = login_response.json()["refresh_token"]
    headers = helpers.get_bearer_headers(login_response.json()["access_token"])

    response = client.post(
        "/api/users/me/change-password",
        headers=headers,
        json={
            "current_password": "oldpassword123",
            "new_password": "newpassword123",
            "confirm_password": "newpassword123",
        },
    )
    assert response.status_code == 200

    # Previously issued refresh tokens are revoked
    refresh_attempt = client.post("/api/auth/refresh", json={"refresh_token": old_refresh_token})
    assert refresh_attempt.status_code == 400

    old_login = client.post(
        "/api/auth/login",
        data={"username": user_data["email"], "password": "oldpassword123"},
    )
    assert old_login.status_code == 401

    new_login = client.post(
        "/api/auth/login",
        data={"username": user_data["email"], "password": "newpassword123"},
    )
    assert new_login.status_code == 200


def test_change_password_same_as_current(helpers, client: TestClient, token):
    """POST /api/users/me/change-password rejects reusing the current password"""
    headers = helpers.get_bearer_headers(token)
    response = client.post(
        "/api/users/me/change-password",
        headers=headers,
        json={
            "current_password": "testpassword123",
            "new_password": "testpassword123",
            "confirm_password": "testpassword123",
        },
    )
    assert response.status_code == 400


def test_change_password_unauthenticated(client: TestClient):
    """POST /api/users/me/change-password returns 401 without token"""
    response = client.post(
        "/api/users/me/change-password",
        json={
            "current_password": "oldpassword123",
            "new_password": "newpassword123",
            "confirm_password": "newpassword123",
        },
    )
    assert response.status_code == 401


def test_change_password_wrong_current(helpers, client: TestClient):
    """POST /api/users/me/change-password rejects an incorrect current password"""
    user_data = {
        "email": "wrongcurrent@fixture.com",
        "name": "Wrong Current User",
        "password": "oldpassword123",
    }
    registered = client.post("/api/auth/register", json=user_data)
    assert registered.status_code == 201
    headers = helpers.get_bearer_headers(create_access_token(user_id=registered.json()["id"]))

    response = client.post(
        "/api/users/me/change-password",
        headers=headers,
        json={
            "current_password": "wrongpassword123",
            "new_password": "newpassword123",
            "confirm_password": "newpassword123",
        },
    )
    assert response.status_code == 400


def test_change_password_mismatch(helpers, client: TestClient):
    """POST /api/users/me/change-password rejects mismatched new passwords"""
    user_data = {
        "email": "mismatch@fixture.com",
        "name": "Mismatch User",
        "password": "oldpassword123",
    }
    registered = client.post("/api/auth/register", json=user_data)
    assert registered.status_code == 201
    headers = helpers.get_bearer_headers(create_access_token(user_id=registered.json()["id"]))

    response = client.post(
        "/api/users/me/change-password",
        headers=headers,
        json={
            "current_password": "oldpassword123",
            "new_password": "newpassword123",
            "confirm_password": "differentpassword123",
        },
    )
    assert response.status_code == 400


def test_change_password_short_password(helpers, client: TestClient, token):
    """POST /api/users/me/change-password rejects new passwords shorter than 8 characters"""
    headers = helpers.get_bearer_headers(token)
    response = client.post(
        "/api/users/me/change-password",
        headers=headers,
        json={
            "current_password": "testpassword123",
            "new_password": "short",
            "confirm_password": "short",
        },
    )
    assert response.status_code == 422


def test_update_me_empty_body(helpers, client: TestClient, token):
    """PATCH /api/users/me with no fields is a no-op and returns 200"""
    headers = helpers.get_bearer_headers(token)
    before = client.get("/api/users/me", headers=headers).json()
    response = client.patch("/api/users/me", headers=headers, json={})
    assert response.status_code == 200
    assert response.json()["name"] == before["name"]


def test_update_me_unauthenticated(client: TestClient):
    """PATCH /api/users/me returns 401 without token"""
    response = client.patch("/api/users/me", json={"name": "Hacker"})
    assert response.status_code == 401


def test_deactivate_me_unauthenticated(client: TestClient):
    """DELETE /api/users/me returns 401 without token"""
    response = client.delete("/api/users/me")
    assert response.status_code == 401


def test_deactivate_me(helpers, client: TestClient, session: Session):
    """DELETE /api/users/me soft deletes the account; subsequent auth fails"""
    user_data = {
        "email": "deleteme@fixture.com",
        "name": "Delete Me",
        "password": "testpassword123",
    }
    registered = client.post("/api/auth/register", json=user_data)
    assert registered.status_code == 201
    user_id = registered.json()["id"]

    login_response = client.post(
        "/api/auth/login",
        data={"username": user_data["email"], "password": user_data["password"]},
    )
    assert login_response.status_code == 200
    refresh_token = login_response.json()["refresh_token"]
    headers = helpers.get_bearer_headers(login_response.json()["access_token"])

    response = client.delete("/api/users/me", headers=headers)
    assert response.status_code == 204

    # User row is kept in the database (soft delete), but marked inactive
    db_user = session.get(User, user_id)
    assert db_user is not None
    assert db_user.is_active is False

    # Deactivated user can no longer authenticate or refresh
    follow_up = client.get("/api/users/me", headers=headers)
    assert follow_up.status_code == 401

    refresh_attempt = client.post("/api/auth/refresh", json={"refresh_token": refresh_token})
    assert refresh_attempt.status_code == 400

    login_attempt = client.post(
        "/api/auth/login",
        data={"username": user_data["email"], "password": user_data["password"]},
    )
    assert login_attempt.status_code == 401

    # Soft-deleted email still cannot be reused for registration
    duplicate_attempt = client.post("/api/auth/register", json=user_data)
    assert duplicate_attempt.status_code == 400
