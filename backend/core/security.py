import os
import json
import time
import hmac
import hashlib
import base64
import secrets
from typing import Dict, Any, Optional

# Secret key for signing JWT tokens
JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY", os.getenv("JWT_SECRET", "aeromarine-spillguard-jwt-ntro-top-secret-key-2026"))
JWT_ALGORITHM = "HS256"
DEFAULT_EXPIRE_SECONDS = int(os.getenv("JWT_EXPIRE_SECONDS", str(60 * 60 * 24))) # 24 hours

def _b64url_encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).decode("utf-8").rstrip("=")

def _b64url_decode(s: str) -> bytes:
    padding = 4 - (len(s) % 4)
    if padding != 4:
        s += "=" * padding
    return base64.urlsafe_b64decode(s.encode("utf-8"))

def hash_password(password: str, salt: Optional[str] = None) -> str:
    """
    Hashes a password with PBKDF2-HMAC-SHA256 and a random salt.
    Format: pbkdf2_sha256$iterations$salt$hash
    """
    if not salt:
        salt = secrets.token_hex(16)
    iterations = 100_000
    derived = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt.encode("utf-8"),
        iterations,
    )
    b64_hash = base64.b64encode(derived).decode("utf-8")
    return f"pbkdf2_sha256${iterations}${salt}${b64_hash}"

def verify_password(plain_password: str, hashed_password: str) -> bool:
    """
    Verifies a plain password against its hashed representation.
    Supports both hashed strings and plain fallback for seeded test accounts.
    """
    if not hashed_password:
        return False
    
    # Handle plain match fallback for test accounts if unhashed
    if not hashed_password.startswith("pbkdf2_sha256$"):
        return hmac.compare_digest(plain_password, hashed_password)

    try:
        parts = hashed_password.split("$")
        if len(parts) != 4:
            return False
        _, iterations_str, salt, target_hash = parts
        iterations = int(iterations_str)
        derived = hashlib.pbkdf2_hmac(
            "sha256",
            plain_password.encode("utf-8"),
            salt.encode("utf-8"),
            iterations,
        )
        calculated_b64 = base64.b64encode(derived).decode("utf-8")
        return hmac.compare_digest(calculated_b64, target_hash)
    except Exception:
        return False

def create_access_token(
    data: Dict[str, Any],
    expires_delta_seconds: Optional[int] = None,
) -> str:
    """
    Generates an RFC 7519 standard HS256 signed JSON Web Token (JWT).
    """
    now = int(time.time())
    expire = now + (expires_delta_seconds if expires_delta_seconds is not None else DEFAULT_EXPIRE_SECONDS)

    payload = dict(data)
    payload.setdefault("iat", now)
    payload["exp"] = expire

    header = {
        "alg": JWT_ALGORITHM,
        "typ": "JWT",
    }

    header_json = json.dumps(header, separators=(",", ":"), sort_keys=True).encode("utf-8")
    payload_json = json.dumps(payload, separators=(",", ":"), sort_keys=True).encode("utf-8")

    header_b64 = _b64url_encode(header_json)
    payload_b64 = _b64url_encode(payload_json)

    signing_input = f"{header_b64}.{payload_b64}".encode("utf-8")
    signature = hmac.new(JWT_SECRET_KEY.encode("utf-8"), signing_input, hashlib.sha256).digest()
    signature_b64 = _b64url_encode(signature)

    return f"{header_b64}.{payload_b64}.{signature_b64}"

def decode_access_token(token: str) -> Dict[str, Any]:
    """
    Decodes and cryptographically verifies an HS256 JWT.
    Raises ValueError on invalid token, tampering, or expiration.
    """
    parts = token.strip().split(".")
    if len(parts) != 3:
        raise ValueError("Invalid JWT format: Expected 3 parts separated by dots.")

    header_b64, payload_b64, signature_b64 = parts

    signing_input = f"{header_b64}.{payload_b64}".encode("utf-8")
    expected_signature = hmac.new(JWT_SECRET_KEY.encode("utf-8"), signing_input, hashlib.sha256).digest()
    actual_signature = _b64url_decode(signature_b64)

    if not hmac.compare_digest(expected_signature, actual_signature):
        raise ValueError("JWT signature verification failed: Token has been altered or key mismatch.")

    try:
        header_bytes = _b64url_decode(header_b64)
        header = json.loads(header_bytes.decode("utf-8"))
        if header.get("alg") != JWT_ALGORITHM:
            raise ValueError(f"Unsupported algorithm '{header.get('alg')}'.")
    except Exception as e:
        raise ValueError(f"Malformed JWT header: {e}")

    try:
        payload_bytes = _b64url_decode(payload_b64)
        payload = json.loads(payload_bytes.decode("utf-8"))
    except Exception as e:
        raise ValueError(f"Malformed JWT payload: {e}")

    now = int(time.time())
    if "exp" in payload and payload["exp"] < now:
        raise ValueError("JWT token has expired.")

    return payload
