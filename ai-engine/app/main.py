from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routers import analyze

app = FastAPI(
    title="SecureVision AI Engine",
    description="AI-powered security analysis, anomaly detection, and risk scoring",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(analyze.router, prefix="/api/analyze", tags=["Analysis"])


@app.get("/api/health")
def health():
    return {"status": "healthy", "service": "SecureVision AI Engine", "version": "1.0.0"}
