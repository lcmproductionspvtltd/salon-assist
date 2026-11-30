"""Password hashing (PBKDF2-SHA256) and signed tokens (JWT, HS256), standard library only."""
import base64
import hashlib
import hmac
import json
import secrets
import time

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from .config import settings
from .database import get_db
from .models import User

_ITERATIONS = 260_000
_bearer = HTTPBearer(auto_error=False)


def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, _ITERATIONS)
    return f"pbkdf2_sha256${_ITERATIONS}${base64.b64encode(salt).decode()}${base64.b64encode(digest).decode()}"


def verify_password(password: str, stored: str) -> bool:
    try:
        _, iterations, salt_b64, digest_b64 = stored.split("$")
        digest = hashlib.pbkdf2_hmac("sha256", password.encode(), base64.b64decode(salt_b64), int(iterations))
        return hmac.compare_digest(digest, base64.b64decode(digest_b64))
    except (ValueError, TypeError):
        return False


def _b64url(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode()


def _b64url_decode(text: str) -> bytes:
    return base64.urlsafe_b64decode(text + "=" * (-len(text) % 4))


def _sign(message: bytes) -> str:
    return _b64url(hmac.new(settings.SECRET_KEY.encode(), message, hashlib.sha256).digest())


def create_token(user: User) -> str:
    """Standard JWT (header.payload.signature) signed with HMAC-SHA256."""
    now = int(time.time())
    header = _b64url(json.dumps({"alg": "HS256", "typ": "JWT"}, separators=(",", ":")).encode())
    payload = _b64url(json.dumps(
        {"sub": str(user.id), "role": user.role, "iat": now, "exp": now + settings.TOKEN_TTL_HOURS * 3600},
        separators=(",", ":"),
    ).encode())
    return f"{header}.{payload}.{_sign(f'{header}.{payload}'.encode())}"


def decode_token(token: str) -> dict | None:
    """Returns the payload when the signature is valid and the token has not expired."""
    try:
        header, payload, signature = token.split(".")
        if not hmac.compare_digest(signature, _sign(f"{header}.{payload}".encode())):
            return None
        if json.loads(_b64url_decode(header)).get("alg") != "HS256":
            return None
        data = json.loads(_b64url_decode(payload))
    except (ValueError, json.JSONDecodeError):
        return None
    return data if data.get("exp", 0) > time.time() else None


def _user_from_credentials(creds: HTTPAuthorizationCredentials | None, db: Session) -> User | None:
    if not creds:
        return None
    payload = decode_token(creds.credentials)
    if not payload or not str(payload.get("sub", "")).isdigit():
        return None
    return db.get(User, int(payload["sub"]))


def current_user_optional(creds: HTTPAuthorizationCredentials | None = Depends(_bearer), db: Session = Depends(get_db)) -> User | None:
    return _user_from_credentials(creds, db)


def current_user(creds: HTTPAuthorizationCredentials | None = Depends(_bearer), db: Session = Depends(get_db)) -> User:
    user = _user_from_credentials(creds, db)
    if not user:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Please sign in to continue.")
    return user


def business_user(user: User = Depends(current_user)) -> User:
    if user.role != "business" or not user.vendor:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "A salon partner account is required.")
    return user
