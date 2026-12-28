from fastapi.testclient import TestClient
from sqlmodel import Session, select
import jwt

from app.config import settings
from app.models import RefreshToken, User


def test_create_user_success(client: TestClient):
    """Test successful user creation"""
    user_data = {
        "email": "test@example.com",
        "name": "Test User",
        "password": "testpassword123",
    }

    response = client.post("/api/auth/register", json=user_data)

    assert response.status_code == 201
    data = response.json()
    assert data["email"] == user_data["email"]
    assert data["name"] == user_data["name"]
    assert "id" in data
    assert isinstance(data["id"], int)
    assert "created_at" in data
    assert "updated_at" in data
    assert "password" not in data
    assert "password_hash" not in data


def test_create_user_duplicate_email(client: TestClient):
    """Test creating user with duplicate email fails"""
    user_data = {
        "email": "duplicate@example.com",
        "name": "First User",
        "password": "password123",
    }

    # Create first user
    response1 = client.post("/api/auth/register", json=user_data)
    assert response1.status_code == 201

    # Try to create second user with same email
    user_data["name"] = "Second User"
    response2 = client.post("/api/auth/register", json=user_data)

    assert response2.status_code == 400
    assert "User with this email already exists" in response2.json()["message"]


def test_create_user_invalid_email(client: TestClient):
    """Test creating user with invalid email fails"""
    user_data = {
        "email": "invalid-email",
        "name": "Test User",
        "password": "password123",
    }

    response = client.post("/api/auth/register", json=user_data)

    assert response.status_code == 422  # Validation error


def test_create_user_short_password(client: TestClient):
    """Test creating user with short password fails"""
    user_data = {
        "email": "test@example.com",
        "name": "Test User",
        "password": "short",  # Less than 8 characters
    }

    response = client.post("/api/auth/register", json=user_data)

    assert response.status_code == 422  # Validation error


def test_create_user_missing_required_fields(client: TestClient):
    """Test creating user with missing required fields fails"""
    # Missing email
    response1 = client.post("/api/auth/register", json={"name": "Test User", "password": "password123"})
    assert response1.status_code == 422

    # Missing password
    response2 = client.post("/api/auth/register", json={"email": "test@example.com", "name": "Test User"})
    assert response2.status_code == 422


def test_create_user_optional_name(client: TestClient):
    """Test creating user without name (optional field) succeeds"""
    user_data = {"email": "noname@example.com", "password": "password123"}

    response = client.post("/api/auth/register", json=user_data)

    assert response.status_code == 201
    data = response.json()
    assert data["email"] == user_data["email"]
    assert data["name"] is None
    assert isinstance(data["id"], int)  # ID should be an integer


def test_user_password_is_hashed(client: TestClient, session: Session):
    """Test that user passwords are properly hashed in database"""
    user_data = {
        "email": "hash@example.com",
        "name": "Hash User",
        "password": "plainpassword123",
    }

    response = client.post("/api/auth/register", json=user_data)
    assert response.status_code == 201

    # Get user from database directly
    user_id = response.json()["id"]
    assert isinstance(user_id, int)
    db_user = session.get(User, user_id)

    assert db_user is not None
    assert db_user.password_hash != user_data["password"]
    print(db_user.password_hash)
    assert db_user.password_hash.startswith("$argon2id$")


def test_jwt_payload_correct(client: TestClient, session: Session, user, token):
    """
    Test that JWT payload contains correct user information
    """
    # Decode and verify token payload
    decoded = jwt.decode(token, settings.secret_key, algorithms=["HS256"])
    assert decoded.get("sub") == str(user["id"])
    assert decoded.get("type") == "access"
    assert type(decoded.get("exp")) == int


def test_logout_requires_token_in_body(client: TestClient, session: Session, user, token):
    login_response = client.post(
        "/api/auth/login",
        data={"username": user["email"], "password": "testpassword123"},
    )
    assert login_response.status_code == 200
    refresh_token = login_response.json()["refresh_token"]
    headers = {"Authorization": f"Bearer {token}"}

    query_response = client.post("/api/auth/logout", params={"refresh_token": refresh_token}, headers=headers)
    assert query_response.status_code == 422

    db_token = session.exec(select(RefreshToken).where(RefreshToken.token == refresh_token)).first()
    assert db_token is not None
    assert db_token.revoked is False

    logout_response = client.post("/api/auth/logout", headers=headers, json={"refresh_token": refresh_token})
    assert logout_response.status_code == 204

    session.refresh(db_token)
    assert db_token.revoked is True

    refresh_response = client.post("/api/auth/refresh", json={"refresh_token": refresh_token})
    assert refresh_response.status_code == 400
    assert refresh_response.json()["message"] == "Invalid refresh token"


def test_refresh_token_cannot_be_reused(client: TestClient, user):
    login_response = client.post(
        "/api/auth/login",
        data={"username": user["email"], "password": "testpassword123"},
    )
    assert login_response.status_code == 200
    first_refresh_token = login_response.json()["refresh_token"]

    refresh_response = client.post("/api/auth/refresh", json={"refresh_token": first_refresh_token})
    assert refresh_response.status_code == 200
    second_refresh_token = refresh_response.json()["refresh_token"]
    assert second_refresh_token != first_refresh_token

    reuse_response = client.post("/api/auth/refresh", json={"refresh_token": first_refresh_token})
    assert reuse_response.status_code == 400
    assert reuse_response.json()["message"] == "Invalid refresh token"
