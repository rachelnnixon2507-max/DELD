"""Authentication and student profile schemas."""

from typing import Literal, Optional
from pydantic import BaseModel, Field


LearningMode = Literal["junior", "engineering"]


class RegisterRequest(BaseModel):
    email: str = Field(..., examples=["student@college.edu"])
    password: str = Field(..., min_length=6)
    full_name: str = Field(..., min_length=2, max_length=120)
    learning_mode: LearningMode = "engineering"
    institution: Optional[str] = None


class LoginRequest(BaseModel):
    email: str
    password: str


class PasswordResetRequest(BaseModel):
    email: str


class ProfileUpdateRequest(BaseModel):
    full_name: Optional[str] = None
    learning_mode: Optional[LearningMode] = None
    institution: Optional[str] = None
    semester_or_grade: Optional[str] = None


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: dict
