from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException

from auth import get_current_user
from database import db


router = APIRouter(
    prefix="/notifications",
    tags=["Notifications"]
)


@router.get("")
def get_notifications(user=Depends(get_current_user)):
    result = (
        db.table("notifications")
        .select("*")
        .eq("user_id", user["id"])
        .order("created_at", desc=True)
        .limit(20)
        .execute()
    )

    unread = (
        db.table("notifications")
        .select("id", count="exact")
        .eq("user_id", user["id"])
        .eq("is_read", False)
        .limit(1)
        .execute()
    )

    return {
        "notifications": result.data,
        "unread_count": unread.count or 0
    }


@router.patch("/read-all")
def mark_all_read(user=Depends(get_current_user)):
    (
        db.table("notifications")
        .update({"is_read": True})
        .eq("user_id", user["id"])
        .eq("is_read", False)
        .execute()
    )

    return {"message": "All notifications marked as read"}


@router.patch("/{notification_id}/read")
def mark_read(
    notification_id: UUID,
    user=Depends(get_current_user)
):
    result = (
        db.table("notifications")
        .update({"is_read": True})
        .eq("id", str(notification_id))
        .eq("user_id", user["id"])
        .select("id")
        .execute()
    )

    if not result.data:
        raise HTTPException(404, "Notification not found")

    return {"message": "Notification marked as read"}