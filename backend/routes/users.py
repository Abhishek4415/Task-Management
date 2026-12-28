# user routes define
from fastapi import APIRouter, Depends

from auth import get_current_user, require_manager
from database import db


router = APIRouter(tags=["Users"])


@router.get("/me")
def get_me(user=Depends(get_current_user)):
    return user


@router.get("/employees")
def get_employees(user=Depends(require_manager)):
    result = (
        db.table("profiles")
        .select("id, name")
        .eq("role", "employee")
        .order("name")
        .execute()
    )

    return result.data