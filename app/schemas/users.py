from datetime import datetime
from pydantic import BaseModel, ConfigDict, EmailStr, Field


class UserBase(BaseModel):
    """Base user schema with common fields"""

    email: EmailStr
    name: str | None = None


class UserCreate(UserBase):
    """Schema for creating a new user"""

    password: str = Field(..., min_length=8, description="Password must be at least 8 characters long")


class User(UserBase):
    """Schema for user response (excludes sensitive data)"""

    id: int
    created_at: datetime
    updated_at: datetime


class UserUpdate(BaseModel):
    """Schema for updating user profile"""

    model_config = ConfigDict(extra="forbid")

    name: str | None = None
    email: EmailStr | None = None


class PasswordChange(BaseModel):
    """Schema for changing the current user's password"""

    model_config = ConfigDict(extra="forbid")

    current_password: str = Field(..., min_length=1)
    new_password: str = Field(..., min_length=8, description="Password must be at least 8 characters long")
    confirm_password: str = Field(..., min_length=8, description="Password must be at least 8 characters long")
