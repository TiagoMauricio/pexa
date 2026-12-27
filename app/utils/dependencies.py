from fastapi import Depends
from sqlmodel import Session
from app.crud.users import find_user_by_id
from app.database import get_session
from app.utils.security import oauth2_scheme, verify_token
from app.models import User
from app.utils.exceptions import exceptions as err


def get_current_user(
    token: str = Depends(dependency=oauth2_scheme),
    session: Session = Depends(get_session),
) -> User:
    token_data = verify_token(token)
    user_id: int = int(token_data["sub"])
    user: User | None = find_user_by_id(user_id=user_id, session=session)
    if not user or not user.is_active:
        raise err.AuthenticationException("Invalid or expired credentials")
    return user
