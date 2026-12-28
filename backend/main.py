import logging

import httpx

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from postgrest.exceptions import APIError

from config import FRONTEND_URL
from routes import users, tasks
from routes import notifications

logger = logging.getLogger(__name__)

# create app instance
app = FastAPI(title = "Task management API")

# create route health
@app.get("/health")
def health_check():
    return {"status" : "healthy"}

app.add_middleware(
    CORSMiddleware,
    allow_origins=[FRONTEND_URL],
    allow_methods=["GET", "POST", "PATCH"],
    allow_headers=["Authorization", "Content-Type"]
)

app.include_router(users.router)
app.include_router(tasks.router)
app.include_router(notifications.router)

@app.get("/health")
def health_check():
    return {"status": "healthy"}


@app.exception_handler(APIError)
async def database_error_handler(request, exc):
    logger.error("Database request failed")

    return JSONResponse(
        status_code=500,
        content={"detail": "Database operation failed"}
    )


@app.exception_handler(httpx.RequestError)
async def network_error_handler(request, exc):
    logger.error("External service request failed")

    return JSONResponse(
        status_code=503,
        content={"detail": "External service unavailable"}
    )