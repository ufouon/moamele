import hashlib
import hmac
import json
import time
from urllib.parse import parse_qsl

from fastapi import Header, HTTPException

from .config import get_settings


def validate_telegram_init_data(init_data: str) -> dict:
    token = get_settings().telegram_bot_token
    if not token:
        raise HTTPException(status_code=503, detail="Telegram authentication is not configured")
    try:
        raw_pairs = parse_qsl(init_data, keep_blank_values=True, strict_parsing=True)
        # Duplicate keys make the signed payload ambiguous; reject rather than silently
        # accepting whichever value dict() happens to retain.
        if len(raw_pairs) != len({key for key, _ in raw_pairs}):
            raise ValueError("Duplicate init data key")
        pairs = dict(raw_pairs)
        supplied_hash = pairs.pop("hash")
        auth_date = int(pairs["auth_date"])
    except (ValueError, KeyError):
        raise HTTPException(status_code=401, detail="Invalid Telegram init data")

    data_check_string = "\\n".join(f"{key}={value}" for key, value in sorted(pairs.items()))
    secret_key = hmac.new(b"WebAppData", token.encode(), hashlib.sha256).digest()
    expected_hash = hmac.new(secret_key, data_check_string.encode(), hashlib.sha256).hexdigest()
    if not hmac.compare_digest(expected_hash, supplied_hash):
        raise HTTPException(status_code=401, detail="Telegram authentication failed")
    age = int(time.time()) - auth_date
    if age < -60 or age > get_settings().telegram_auth_max_age_seconds:
        raise HTTPException(status_code=401, detail="Telegram authentication data expired")
    try:
        user = json.loads(pairs["user"])
        if not isinstance(user, dict):
            raise ValueError("Telegram user must be an object")
        user_id = int(user["id"])
    except (KeyError, ValueError, TypeError, json.JSONDecodeError):
        raise HTTPException(status_code=401, detail="Telegram user data is missing")
    return {"id": user_id, "user": user}


async def require_telegram_user(x_telegram_init_data: str = Header(default="")) -> dict:
    if not x_telegram_init_data:
        raise HTTPException(status_code=401, detail="Telegram authentication required")
    return validate_telegram_init_data(x_telegram_init_data)
