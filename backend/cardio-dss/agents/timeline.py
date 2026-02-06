from datetime import datetime

class Timeline:
    def finalize(self, steps, started_at):
        # derive overall safety (simple rule)
        overall = "LOW"
        score = 9.0
        for s in steps:
            if s.get("risk_level") == "HIGH":
                overall = "HIGH"
                score = min(score, 4.5)
            elif s.get("risk_level") == "MODERATE" and overall != "HIGH":
                overall = "MODERATE"
                score = min(score, 7.5)

        return {
            "timestamp": datetime.utcnow().isoformat() + "Z",
            "timeline": steps,
            "decision_quality": "GUIDELINE_COMPLIANT",
            "audit_passed": overall != "HIGH",
            "overall_risk_level": overall,
            "overall_safety_score": round(score, 1),
        }
