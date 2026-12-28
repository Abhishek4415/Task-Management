# Supabase's Auth server provides an endpoint for validating access tokens and retrieving authenticated user information.


import httpx

from fastapi import Depends, HTTPException
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

from config import SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY
from database import db


security = HTTPBearer(auto_error=False)


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    if not credentials:
        raise HTTPException(401, "Authentication required")

    response = httpx.get(
        f"{SUPABASE_URL}/auth/v1/user",
        headers={
            "apikey": SUPABASE_PUBLISHABLE_KEY,
            "Authorization": f"Bearer {credentials.credentials}"
        },
        timeout=10.0
    )

    if response.status_code in (400, 401, 403):
        raise HTTPException(401, "Invalid or expired token")

    if response.status_code != 200:
        raise HTTPException(503, "Authentication service unavailable")

    user_id = response.json()["id"]

    result = (
        db.table("profiles")
        .select("*")
        .eq("id", user_id)
        .limit(1)
        .execute()
    )

    if not result.data:
        raise HTTPException(403, "User profile not configured")

    return result.data[0]


def require_manager(user=Depends(get_current_user)):
    if user["role"] != "manager":
        raise HTTPException(403, "Manager access required")

    return user