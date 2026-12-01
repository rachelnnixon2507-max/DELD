"""Authentication, student profile, and learning-mode endpoints."""

from typing import Dict
from fastapi import APIRouter, HTTPException, status

from app.core.security import create_access_token, get_password_hash, verify_password
from app.schemas.auth import LoginRequest, PasswordResetRequest, ProfileUpdateRequest, RegisterRequest, TokenResponse

router = APIRouter(prefix="/auth", tags=["Authentication"])

# In-memory dev store fallback alongside PostgreSQL ORM models
_USERS_STORE: Dict[str, dict] = {
    "demo@circuitmind.ai": {
        "id": "usr-demo-1",
        "email": "demo@circuitmind.ai",
        "full_name": "Alex Rivera",
        "hashed_password": get_password_hash("circuitmind123"),
        "learning_mode": "engineering",
        "institution": "CircuitMind Open Lab",
        "semester_or_grade": "Semester 3 — Digital Electronics",
    }
}


@router.post(
    "/register",
    response_model=TokenResponse,
    summary="Register a new student account",
    description="Creates a new student account and initializes their Junior or Engineering learning mode profile.",
)
async def register(payload: RegisterRequest):
    email = payload.email.lower().strip()
    if email in _USERS_STORE:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email already registered.")

    user = {
        "id": f"usr-{len(_USERS_STORE) + 1}",
        "email": email,
        "full_name": payload.full_name,
        "hashed_password": get_password_hash(payload.password),
        "learning_mode": payload.learning_mode,
        "institution": payload.institution or "Independent Learner",
        "semester_or_grade": "Beginner" if payload.learning_mode == "junior" else "Undergraduate",
    }
    _USERS_STORE[email] = user
    token = create_access_token(user["id"])
    safe_user = {k: v for k, v in user.items() if k != "hashed_password"}
    return TokenResponse(access_token=token, user=safe_user)


@router.post(
    "/login",
    response_model=TokenResponse,
    summary="Authenticate student",
    description="Verifies credentials and issues a bearer JWT access token.",
)
async def login(payload: LoginRequest):
    email = payload.email.lower().strip()
    user = _USERS_STORE.get(email)
    if not user or not verify_password(payload.password, user["hashed_password"]):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password.")

    token = create_access_token(user["id"])
    safe_user = {k: v for k, v in user.items() if k != "hashed_password"}
    return TokenResponse(access_token=token, user=safe_user)


@router.post(
    "/password-recovery",
    summary="Request password recovery",
    description="Initiates a password reset workflow without revealing account existence.",
)
async def password_recovery(payload: PasswordResetRequest):
    return {
        "status": "accepted",
        "message": f"If an account exists for {payload.email}, password recovery instructions have been dispatched.",
    }


@router.patch(
    "/profile/{email}",
    summary="Update student profile and learning mode",
    description="Updates the student's active learning mode (junior or engineering) and profile metadata.",
)
async def update_profile(email: str, payload: ProfileUpdateRequest):
    user = _USERS_STORE.get(email.lower().strip())
    if not user:
        raise HTTPException(status_code=404, detail="Student profile not found.")
    if payload.full_name is not None:
        user["full_name"] = payload.full_name
    if payload.learning_mode is not None:
        user["learning_mode"] = payload.learning_mode
    if payload.institution is not None:
        user["institution"] = payload.institution
    if payload.semester_or_grade is not None:
        user["semester_or_grade"] = payload.semester_or_grade
    return {k: v for k, v in user.items() if k != "hashed_password"}
