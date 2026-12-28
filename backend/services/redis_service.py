import time

from fastapi import HTTPException
from redis import Redis
from redis.exceptions import RedisError

from config import REDIS_URL


redis_client = Redis.from_url(
    REDIS_URL,
    socket_connect_timeout=3,
    socket_timeout=3
)

MAX_REQUESTS = 10
WINDOW = 60


def enforce_rate_limit(user_id: str):
    now = int(time.time())
    window = now // WINDOW

    key = f"task-write:{user_id}:{window}"

    try:
        with redis_client.pipeline(transaction=True) as pipe:
            pipe.incr(key)
            pipe.expire(key, WINDOW)

            count, _ = pipe.execute()

    except RedisError:
        raise HTTPException(
            503,
            "Rate limiting service unavailable"
        )

    if count > MAX_REQUESTS:
        raise HTTPException(
            status_code=429,
            detail="Too many requests. Try again later.",
            headers={
                "Retry-After": str(WINDOW - (now % WINDOW))
            }
        )