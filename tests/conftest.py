import pytest
from fastapi.testclient import TestClient
from sqlmodel import Session, SQLModel, create_engine, select
from sqlmodel.pool import StaticPool

from app.database import get_session
from app.main import app
from app.utils.security import create_access_token


# define helper class following this post:
# https://stackoverflow.com/questions/33508060/create-and-import-helper-functions-in-tests-without-creating-packages-in-test-di#comment108181817_42156088#answer-42156088
class Helpers:
    @staticmethod
    def get_bearer_headers(bearer_token: str):
        headers = {"Authorization": f"Bearer {bearer_token}"}
        return headers

    @staticmethod
    def transaction_payload():
        payload: dict[str, str | int] = {
            "category_id": 1,
            "amount": 25,
            "description": "Test Income",
            "date": "2025-12-30",
            "account_id": 1,
        }
        return payload

    @staticmethod
    def category_payload():
        payload: dict[str, str | bool] = {
            "name": "Test Category",
            "is_expense": True,
            "description": "Test Description",
        }
        return payload


@pytest.fixture
def helpers():
    return Helpers


### END helpers


@pytest.fixture(scope="module", name="session")
def session_fixture():
    """Create a test database session"""
    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    SQLModel.metadata.create_all(engine)
    with Session(engine) as session:
        # Create default categories
        from app.database import DEFAULT_CATEGORIES
        from app.models import Category

        for c in DEFAULT_CATEGORIES:
            existing = session.exec(select(Category).where(Category.name == c[0], Category.is_default)).first()

            if not existing:
                new_category = Category(name=c[0], is_default=True, is_expense=c[1])
                session.add(new_category)

        session.commit()
        yield session


@pytest.fixture(scope="module", name="client")
def client_fixture(session: Session):
    """Create a test client with dependency override"""

    def get_session_override():
        return session

    app.dependency_overrides[get_session] = get_session_override
    client = TestClient(app)
    yield client
    app.dependency_overrides.clear()


@pytest.fixture(scope="module", name="user")
def user_created(client: TestClient):

    test_password = "testpassword123"
    user_data = {
        "id": 1,
        "email": "user@fixture.com",
        "name": "Fixture User",
        "password": test_password,
    }

    response = client.post("/api/auth/register", json=user_data)

    yield response.json()


@pytest.fixture(scope="module", name="token")
def jwt_token(client: TestClient, user):

    token = create_access_token(user_id=user["id"])
    yield token


@pytest.fixture(scope="module", name="account")
def create_account(client: TestClient, token: str):
    headers = Helpers.get_bearer_headers(token)
    payload = {"name": "string", "currency_code": "str", "description": "string"}
    account = client.post("api/accounts", headers=headers, json=payload)
    yield account.json()


@pytest.fixture(scope="module", name="second_account")
def second_account_fixture(client: TestClient, token: str):
    headers = Helpers.get_bearer_headers(token)
    payload = {"name": "second-account", "currency_code": "USD", "description": ""}
    account = client.post("/api/accounts", headers=headers, json=payload)
    assert account.status_code == 201
    yield account.json()


@pytest.fixture(scope="module", name="second_user")
def second_user_fixture(client: TestClient):
    user_data = {
        "id": 2,
        "email": "member@fixture.com",
        "name": "Member User",
        "password": "testpassword123",
    }
    response = client.post("/api/auth/register", json=user_data)
    yield response.json()


@pytest.fixture(scope="module", name="second_token")
def second_token_fixture(second_user):
    token = create_access_token(user_id=second_user["id"])
    yield token


@pytest.fixture(scope="module", name="third_user")
def third_user_fixture(client: TestClient):
    user_data = {
        "email": "third@fixture.com",
        "name": "Third User",
        "password": "testpassword123",
    }
    response = client.post("/api/auth/register", json=user_data)
    assert response.status_code == 201
    yield response.json()


@pytest.fixture(scope="module", name="deactivated_user")
def deactivated_user_fixture(client: TestClient, session: Session):
    user_data = {
        "email": "deactivated@fixture.com",
        "name": "Deactivated User",
        "password": "testpassword123",
    }
    response = client.post("/api/auth/register", json=user_data)
    assert response.status_code == 201
    user = response.json()

    from app.models import User

    db_user = session.get(User, user["id"])
    assert db_user is not None
    db_user.is_active = False
    session.add(db_user)
    session.commit()

    yield user
