from fastapi import APIRouter
from pydantic import BaseModel
from typing import Any, Optional
from app.services.anomaly_detector import (
    analyze_login_anomaly,
    analyze_logs,
    predict_attack_probability,
    generate_recommendations,
)

router = APIRouter()


class LoginAnomalyRequest(BaseModel):
    user_id: str
    login_history: list[dict[str, Any]]


class LogAnalysisRequest(BaseModel):
    logs: list[dict[str, Any]]


class RiskScoreRequest(BaseModel):
    metrics: dict[str, Any]
    risk_factors: Optional[dict[str, Any]] = None


@router.post("/login-anomaly")
def login_anomaly(req: LoginAnomalyRequest):
    return analyze_login_anomaly(req.user_id, req.login_history)


@router.post("/logs")
def log_analysis(req: LogAnalysisRequest):
    return analyze_logs(req.logs)


@router.post("/predict-attacks")
def predict_attacks(req: RiskScoreRequest):
    return predict_attack_probability(req.metrics)


@router.post("/recommendations")
def recommendations(req: RiskScoreRequest):
    risk_score = req.risk_factors.get("overall_score", 0) if req.risk_factors else 0
    return {"recommendations": generate_recommendations(risk_score, req.metrics)}


@router.post("/risk-score")
def calculate_risk(req: RiskScoreRequest):
    metrics = req.metrics
    factors = req.risk_factors or {}

    attack_freq = min(30, factors.get("attack_count", 0) * 2)
    failed_logins = min(20, metrics.get("failedLoginAttempts", 0) * 3)
    threat_severity = min(30, factors.get("critical_count", 0) * 10 + factors.get("high_count", 0) * 5)
    ai_anomaly = min(20, factors.get("anomaly_score", 0))

    overall = min(100, int(attack_freq + failed_logins + threat_severity + ai_anomaly))

    return {
        "overall_score": overall,
        "risk_level": "low" if overall <= 30 else "medium" if overall <= 60 else "high" if overall <= 80 else "critical",
        "breakdown": {
            "attack_frequency": attack_freq,
            "failed_logins": failed_logins,
            "threat_severity": threat_severity,
            "ai_anomaly_score": ai_anomaly,
        },
        "recommendations": generate_recommendations(overall, metrics),
    }
