from collections.abc import Sequence

from sqlalchemy.exc import IntegrityError
from sqlmodel import Session, select

from app.models import User
from app.schemas.users import PasswordChange, UserCreate, UserUpdate
from app.utils import messages
from app.utils.exceptions import exceptions as err
from app.utils.security import hash_password, revoke_all_user_refresh_tokens, verify_password


def find_user_by_email(email: str, session: Session) -> User | None:
    database_query = select(User).where(User.email == email, User.is_active)
    user = session.exec(database_query).first()
    return user


def find_any_user_by_email(email: str, session: Session) -> User | None:
    """Find a user by email regardless of active status (used for duplicate checks)"""
    database_query = select(User).where(User.email == email)
    user = session.exec(database_query).first()
    return user


def find_user_by_id(user_id: int, session: Session) -> User | None:
    return session.get(User, user_id)


def create_user(user: UserCreate, session: Session) -> User:
    new_user = User(email=user.email, name=user.name, password_hash=hash_password(user.password))
    session.add(new_user)
    try:
        session.commit()
    except IntegrityError as exc:
        session.rollback()
        raise err.DuplicateEntityException(messages.EMAIL_ALREADY_EXISTS) from exc
    session.refresh(new_user)
    return new_user


def find_all_users(session: Session) -> Sequence[User]:
    database_query = select(User)
    users = session.exec(database_query).all()
    return users


def update_user(user: User, user_data: UserUpdate, session: Session) -> User:
    if "name" in user_data.model_fields_set:
        user.name = user_data.name
    if user_data.email is not None and user_data.email != user.email:
        existing_user = find_any_user_by_email(user_data.email, session)
        if existing_user and existing_user.id != user.id:
            raise err.DuplicateEntityException(messages.EMAIL_ALREADY_EXISTS)
        user.email = user_data.email
    session.add(user)
    try:
        session.commit()
    except IntegrityError as exc:
        session.rollback()
        raise err.DuplicateEntityException(messages.EMAIL_ALREADY_EXISTS) from exc
    session.refresh(user)
    return user


def change_password(user: User, password_data: PasswordChange, session: Session) -> None:
    if not verify_password(password_data.current_password, user.password_hash):
        raise err.BadRequestException(messages.CURRENT_PASSWORD_INCORRECT)
    if password_data.new_password != password_data.confirm_password:
        raise err.BadRequestException(messages.NEW_PASSWORDS_DO_NOT_MATCH)
    if password_data.new_password == password_data.current_password:
        raise err.BadRequestException(messages.NEW_PASSWORD_SAME_AS_CURRENT)

    user.password_hash = hash_password(password_data.new_password)
    session.add(user)
    # Revoke existing refresh tokens in the same transaction as the password change
    revoke_all_user_refresh_tokens(user.id, session)
    session.commit()
    session.refresh(user)


def deactivate_user(user: User, session: Session) -> None:
    """Soft delete a user by deactivating the account and revoking its sessions"""
    user.is_active = False
    session.add(user)
    revoke_all_user_refresh_tokens(user.id, session)
    session.commit()
