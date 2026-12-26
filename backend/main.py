from fastapi import FastAPI

# create app instance
app = FastAPI(title = "Task management API")

# create route health
@app.get("/health")
def health_check():
    return {"status" : "healthy"}

