import pytest
from fastapi.testclient import TestClient
from sqlalchemy import func
from sqlmodel import select

from app.models import AccountMembership
from app.utils.messages import MEMBERSHIP_ALREADY_EXISTS, USER_NOT_FOUND


def test_get_user_accounts_with_owner_field(helpers, client: TestClient, token, account):
    """GET /api/users/{user_id}/accounts returns accounts with an owner field"""
    headers = helpers.get_bearer_headers(token)
    response = client.get(f"/api/users/{account['id']}/accounts", headers=headers)
    assert response.status_code == 200
    data = response.json()
    assert len(data) > 0
    assert "owner" in data[0]


def test_owner_is_correct(helpers, client: TestClient, token, user, account):
    """The owner field matches the user who created the account"""
    # Register to get the user id from the response
    owner_headers = helpers.get_bearer_headers(token)

    response = client.get(f"/api/users/{user['id']}/accounts", headers=owner_headers)
    data = response.json()
    assert data[0]["id"] == account["id"]
    assert data[0]["owner"] == user["id"]


def test_get_user_accounts_forbidden(helpers, client: TestClient, token, second_user):
    """GET /api/users/{other_id}/accounts returns 403 when accessing another user's accounts"""
    headers = helpers.get_bearer_headers(token)
    response = client.get(f"/api/users/{second_user['id']}/accounts", headers=headers)
    assert response.status_code == 403


def test_get_user_accounts_member_count(helpers, client: TestClient, token, user, account, session):
    """GET /api/users/{user_id}/accounts returns member_count for each account"""
    headers = helpers.get_bearer_headers(token)
    response = client.get(f"/api/users/{user['id']}/accounts", headers=headers)
    assert response.status_code == 200
    data = response.json()
    by_id = {a["id"]: a for a in data}
    assert by_id[account["id"]]["member_count"] == 1
    for item in data:
        expected = session.exec(select(func.count()).select_from(AccountMembership).where(AccountMembership.account_id == item["id"])).one()
        assert item["member_count"] == expected


def test_add_account_member(helpers, client: TestClient, token, account, second_user):
    """POST /api/accounts/{id}/members adds a member with role member"""
    headers = helpers.get_bearer_headers(token)
    payload = {"user_id": second_user["id"]}
    response = client.post(f"/api/accounts/{account['id']}/members", headers=headers, json=payload)
    assert response.status_code == 201
    data = response.json()
    assert data["user_id"] == second_user["id"]
    assert data["role"] == "member"
    assert data["is_owner"] is False


def test_add_account_member_duplicate(helpers, client: TestClient, token, account, second_user):
    """POST /api/accounts/{id}/members returns 400 when member already exists"""
    headers = helpers.get_bearer_headers(token)
    payload = {"user_id": second_user["id"]}
    response = client.post(f"/api/accounts/{account['id']}/members", headers=headers, json=payload)
    assert response.status_code == 400


def test_add_account_member_user_not_found(helpers, client: TestClient, token, account):
    """POST /api/accounts/{id}/members returns 404 for a nonexistent user"""
    headers = helpers.get_bearer_headers(token)
    response = client.post(
        f"/api/accounts/{account['id']}/members",
        headers=headers,
        json={"user_id": 9999},
    )
    assert response.status_code == 404


def test_add_account_member_not_owner(helpers, client: TestClient, second_token, account):
    """POST /api/accounts/{id}/members returns 403 when caller is not the account owner"""
    headers = helpers.get_bearer_headers(second_token)
    response = client.post(
        f"/api/accounts/{account['id']}/members",
        headers=headers,
        json={"user_id": 9999},
    )
    assert response.status_code == 403


def test_get_account_members(helpers, client: TestClient, token, account, second_user):
    """GET /api/accounts/{id}/members returns all members including the new one"""
    headers = helpers.get_bearer_headers(token)
    response = client.get(f"/api/accounts/{account['id']}/members", headers=headers)
    assert response.status_code == 200
    user_ids = [m["user_id"] for m in response.json()]
    assert second_user["id"] in user_ids


def test_member_sees_account_in_list(helpers, client: TestClient, second_token, second_user, account):
    """A member can see the shared account in their list, with the correct owner"""
    headers = helpers.get_bearer_headers(second_token)
    response = client.get(f"/api/users/{second_user['id']}/accounts", headers=headers)
    assert response.status_code == 200
    data = response.json()
    account_ids = [a["id"] for a in data]
    assert account["id"] in account_ids
    assert all("owner" in a for a in data)


def test_remove_account_member(helpers, client: TestClient, token, account, second_user):
    """DELETE /api/accounts/{id}/members/{user_id} removes a member"""
    headers = helpers.get_bearer_headers(token)
    response = client.delete(f"/api/accounts/{account['id']}/members/{second_user['id']}", headers=headers)
    assert response.status_code == 204

    # Verify member is no longer listed
    members_response = client.get(f"/api/accounts/{account['id']}/members", headers=headers)
    user_ids = [m["user_id"] for m in members_response.json()]
    assert second_user["id"] not in user_ids


def test_member_count_increases_when_member_added(helpers, client: TestClient, token, user, account, second_user):
    """member_count reflects memberships added after account creation"""
    headers = helpers.get_bearer_headers(token)
    response = client.post(
        f"/api/accounts/{account['id']}/members",
        headers=headers,
        json={"user_id": second_user["id"]},
    )
    assert response.status_code == 201

    response = client.get(f"/api/users/{user['id']}/accounts", headers=headers)
    assert response.status_code == 200
    by_id = {a["id"]: a for a in response.json()}
    assert by_id[account["id"]]["member_count"] == 2


def test_add_account_member_by_email(helpers, client: TestClient, token, second_account, second_user):
    """POST /api/accounts/{id}/members adds a member by email with role member"""
    headers = helpers.get_bearer_headers(token)
    response = client.post(
        f"/api/accounts/{second_account['id']}/members",
        headers=headers,
        json={"email": second_user["email"]},
    )
    assert response.status_code == 201
    data = response.json()
    assert data["user_id"] == second_user["id"]
    assert data["email"] == second_user["email"]
    assert data["role"] == "member"
    assert data["is_owner"] is False


def test_add_account_member_by_unknown_email(helpers, client: TestClient, token, account):
    """POST /api/accounts/{id}/members returns 404 for an unknown email"""
    headers = helpers.get_bearer_headers(token)
    response = client.post(
        f"/api/accounts/{account['id']}/members",
        headers=headers,
        json={"email": "unknown-user@example.com"},
    )
    assert response.status_code == 404
    assert response.json()["message"] == USER_NOT_FOUND


def test_add_account_member_by_deactivated_user_email(helpers, client: TestClient, token, account, deactivated_user):
    """POST /api/accounts/{id}/members returns 404 for a deactivated user's email"""
    headers = helpers.get_bearer_headers(token)
    response = client.post(
        f"/api/accounts/{account['id']}/members",
        headers=headers,
        json={"email": deactivated_user["email"]},
    )
    assert response.status_code == 404
    assert response.json()["message"] == USER_NOT_FOUND


def test_add_account_member_by_email_duplicate(helpers, client: TestClient, token, second_account, third_user):
    """POST /api/accounts/{id}/members returns 400 when the email is already a member"""
    headers = helpers.get_bearer_headers(token)
    first_response = client.post(
        f"/api/accounts/{second_account['id']}/members",
        headers=headers,
        json={"email": third_user["email"]},
    )
    assert first_response.status_code == 201

    second_response = client.post(
        f"/api/accounts/{second_account['id']}/members",
        headers=headers,
        json={"email": third_user["email"]},
    )
    assert second_response.status_code == 400
    assert second_response.json()["message"] == MEMBERSHIP_ALREADY_EXISTS


@pytest.mark.parametrize(
    "payload",
    [
        {"email": "both@example.com", "user_id": 1},
        {},
        {"email": None, "user_id": None},
    ],
)
def test_add_account_member_requires_exactly_one_identifier(helpers, client: TestClient, token, account, payload):
    """POST /api/accounts/{id}/members returns 422 unless exactly one identifier is provided"""
    headers = helpers.get_bearer_headers(token)
    response = client.post(
        f"/api/accounts/{account['id']}/members",
        headers=headers,
        json=payload,
    )
    assert response.status_code == 422
