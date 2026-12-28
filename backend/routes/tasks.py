from datetime import datetime, timezone
from uuid import UUID

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query

from auth import get_current_user, require_manager
from database import db
from schemas import TaskCreate, TaskStatusUpdate
from services.redis_service import enforce_rate_limit
from services.email_service import send_email


router = APIRouter(tags=["Tasks"])


def scope_tasks(query, user):
    if user["role"] == "manager":
        return query.eq("created_by", user["id"])

    if user["role"] == "employee":
        return query.eq("assigned_to", user["id"])

    raise HTTPException(403, "Access denied")


@router.post("/tasks", status_code=201)
def create_task(
    task: TaskCreate,
    background_tasks: BackgroundTasks,
    user=Depends(require_manager)
):
    enforce_rate_limit(user["id"])

    employee = (
        db.table("profiles")
        .select("id")
        .eq("id", str(task.assigned_to))
        .eq("role", "employee")
        .limit(1)
        .execute()
    )

    if not employee.data:
        raise HTTPException(404, "Employee not found")

    result = (
        db.table("tasks")
        .insert({
            "title": task.title,
            "description": task.description,
            "assigned_to": str(task.assigned_to),
            "created_by": user["id"]
        })
        .execute()
    )

    created_task = result.data[0]

    background_tasks.add_task(
        send_email,
        user["id"],
        created_task["assigned_to"],
        "New task assigned",
        f"{user['name']} assigned you a new task: {task.title}"
    )

    return created_task


@router.get("/tasks")
def get_tasks(
    user=Depends(get_current_user),
    offset: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=100)
):
<<<<<<< HEAD
    query = db.table("tasks").select(
        "*, "
        "assignee:profiles!tasks_assigned_to_fkey(name), "
        "assigned_by:profiles!tasks_created_by_fkey(name)"
    )
=======
    creator =  "assignee:profiles!tasks_assigned_to_fkey(name)"
    assignee = "assigned_by:profiles!tasks_created_by_fkey(name)"
    query = db.table("tasks").select("*",creator,assignee)
>>>>>>> origin/develop

    result = (
        scope_tasks(query, user)
        .order("created_at", desc=True)
        .range(offset, offset + limit - 1)
        .execute()
    )

    return result.data


@router.get("/tasks/{task_id}")
def get_task(
    task_id: UUID,
    user=Depends(get_current_user)
):
    query = (
        db.table("tasks")
        .select("*")
        .eq("id", str(task_id))
    )

    result = scope_tasks(query, user).execute()

    if not result.data:
        raise HTTPException(404, "Task not found")

    return result.data[0]


@router.patch("/tasks/{task_id}/status")
def update_task_status(
    task_id: UUID,
    task: TaskStatusUpdate,
    background_tasks: BackgroundTasks,
    user=Depends(get_current_user)
):
    enforce_rate_limit(user["id"])

    existing_task = get_task(task_id, user)

    if existing_task["status"] == task.status:
        return existing_task

    query = (
        db.table("tasks")
        .update({
            "status": task.status,
            "updated_at": datetime.now(timezone.utc).isoformat()
        })
        .eq("id", str(task_id))
        .eq("status", existing_task["status"])
    )

    result = scope_tasks(query, user).select("*").execute()

    if not result.data:
        raise HTTPException(
            409,
            "Task changed. Please refresh and try again."
        )

    updated_task = result.data[0]

    if task.status == "completed":
        background_tasks.add_task(
            send_email,
            user["id"],
            updated_task["created_by"],
            "Task completed",
            f"{user['name']} completed the task: {updated_task['title']}"
        )

    return updated_task


@router.get("/dashboard")
def get_dashboard(user=Depends(get_current_user)):
    counts = {}

    for status in ("pending", "in_progress", "completed"):
        query = (
            db.table("tasks")
            .select("id", count="exact")
            .eq("status", status)
        )

        result = scope_tasks(query, user).limit(1).execute()

        counts[status] = result.count or 0

    return {
        "total": sum(counts.values()),
        **counts
    }