from datetime import datetime
from typing import Any
import pandas as pd
from sklearn.ensemble import IsolationForest
import numpy as np


def parse_timestamp(ts: Any) -> datetime:
    if isinstance(ts, datetime):
        return ts
    if isinstance(ts, str):
        return datetime.fromisoformat(ts.replace("Z", "+00:00"))
    return datetime.now()


def analyze_login_anomaly(user_id: str, login_history: list[dict]) -> dict:
    """
    Detect impossible travel and suspicious login patterns.
    Example: User logs in from Ethiopia, then Russia, China, Brazil within 10 minutes.
    """
    if not login_history or len(login_history) < 2:
        return {
            "anomaly_detected": False,
            "risk_score": 0,
            "recommendation": "Insufficient login history for analysis",
            "details": {},
        }

    df = pd.DataFrame(login_history)
    if "timestamp" in df.columns:
        df["timestamp"] = df["timestamp"].apply(parse_timestamp)
    else:
        df["timestamp"] = pd.to_datetime("now")

    df = df.sort_values("timestamp")

    locations = df["location"].dropna().unique().tolist() if "location" in df.columns else []
    failed_count = (~df["success"]).sum() if "success" in df.columns else 0

    time_span_seconds = (df["timestamp"].iloc[-1] - df["timestamp"].iloc[0]).total_seconds()
    rapid_location_change = len(locations) >= 3 and time_span_seconds < 600

    risk_score = int(failed_count * 10)
    details = {
        "locations": locations,
        "unique_locations": len(locations),
        "time_span_minutes": round(time_span_seconds / 60, 2),
        "failed_attempts": int(failed_count),
        "rapid_location_change": rapid_location_change,
    }

    if rapid_location_change:
        risk_score += 50
        recommendation = (
            f"CRITICAL: Impossible travel detected - {len(locations)} countries "
            f"in {details['time_span_minutes']} minutes. Force MFA immediately."
        )
    elif failed_count >= 3:
        risk_score += 25
        recommendation = "Multiple failed login attempts detected. Consider account lockout."
    elif len(locations) >= 2 and time_span_seconds < 3600:
        risk_score += 20
        recommendation = "Unusual location change within 1 hour. Verify user identity."
    else:
        recommendation = "Login pattern appears normal."

    risk_score = min(100, risk_score)
    anomaly_detected = risk_score >= 30

    actions = []
    if anomaly_detected:
        actions.append("force_mfa")
        actions.append("generate_alert")
    if risk_score >= 61:
        actions.append("increase_risk_score")
        actions.append("flag_high_risk_user")

    return {
        "anomaly_detected": anomaly_detected,
        "risk_score": risk_score,
        "risk_level": _risk_level(risk_score),
        "recommendation": recommendation,
        "recommended_actions": actions,
        "details": details,
        "user_id": user_id,
    }


def analyze_logs(logs: list[dict]) -> dict:
    """Analyze security logs for anomalies using Isolation Forest."""
    if not logs or len(logs) < 5:
        return {"anomalies": [], "risk_score": 0, "message": "Insufficient log data"}

    df = pd.DataFrame(logs)

    severity_map = {"low": 1, "medium": 2, "high": 3, "critical": 4}
    df["severity_num"] = df.get("severity", "low").map(severity_map).fillna(1)
    df["blocked_num"] = df.get("blocked", False).astype(int)

    features = df[["severity_num", "blocked_num"]].values

    if len(features) < 5:
        return {"anomalies": [], "risk_score": 0}

    model = IsolationForest(contamination=0.1, random_state=42)
    predictions = model.fit_predict(features)

    anomalies = []
    for i, pred in enumerate(predictions):
        if pred == -1:
            anomalies.append({
                "index": i,
                "log": logs[i],
                "reason": "Statistical anomaly detected",
            })

    risk_score = min(100, len(anomalies) * 15 + int(df["severity_num"].mean() * 10))

    return {
        "anomalies": anomalies[:20],
        "anomaly_count": len(anomalies),
        "risk_score": risk_score,
        "risk_level": _risk_level(risk_score),
        "total_logs_analyzed": len(logs),
    }


def predict_attack_probability(metrics: dict) -> dict:
    """Predict likelihood of future attacks based on historical metrics."""
    xss = metrics.get("xssAttempts", 0)
    sqli = metrics.get("sqlInjectionAttempts", 0)
    brute = metrics.get("failedLoginAttempts", 0)
    blocked = metrics.get("blockedRequests", 0)

    total = xss + sqli + brute + 1
    xss_prob = min(0.95, xss / total + 0.1)
    sqli_prob = min(0.95, sqli / total + 0.1)
    brute_prob = min(0.95, brute / total + 0.05)

    overall = min(0.99, (xss_prob + sqli_prob + brute_prob) / 3)

    return {
        "predictions": {
            "xss": round(xss_prob, 3),
            "sql_injection": round(sqli_prob, 3),
            "brute_force": round(brute_prob, 3),
        },
        "overall_attack_probability": round(overall, 3),
        "recommendation": _prediction_recommendation(overall, metrics),
    }


def generate_recommendations(risk_score: int, metrics: dict) -> list[str]:
    recs = []
    if metrics.get("xssAttempts", 0) > 0:
        recs.append("Deploy strict Content-Security-Policy headers across all applications.")
    if metrics.get("sqlInjectionAttempts", 0) > 0:
        recs.append("Audit all database queries and enforce parameterized statements.")
    if metrics.get("failedLoginAttempts", 0) > 5:
        recs.append("Enable mandatory MFA for all user accounts.")
    if risk_score > 60:
        recs.append("Conduct immediate security incident review.")
    if not recs:
        recs.append("Maintain current security posture and continue monitoring.")
    return recs


def _risk_level(score: int) -> str:
    if score <= 30:
        return "low"
    if score <= 60:
        return "medium"
    if score <= 80:
        return "high"
    return "critical"


def _prediction_recommendation(probability: float, metrics: dict) -> str:
    if probability > 0.7:
        return "High attack probability - increase monitoring and enable enhanced WAF rules."
    if probability > 0.4:
        return "Moderate threat level - review recent blocked requests and patch vulnerabilities."
    return "Low predicted attack probability - maintain standard security controls."
