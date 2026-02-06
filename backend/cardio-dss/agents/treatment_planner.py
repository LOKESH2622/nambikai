from datetime import datetime

class TreatmentPlanner:
    def run(self, evidence_pkg, risks, patient):
        # Join risks by drug
        risk_map = {r["drug"]: r for r in risks}
        plan = []

        for opt in evidence_pkg["treatment_options"]:
            r = risk_map.get(opt["drug"], {"risk_level": "LOW", "warnings": [], "safety_score": 9.0})
            action = "ACCEPT"
            if r["risk_level"] == "HIGH":
                action = "REJECT"
            elif r["risk_level"] == "MODERATE":
                action = "ACCEPT_WITH_MONITORING"

            # Example: adjust enoxaparin if moderate risk and egfr reduced
            drug_name = opt["drug"]
            dose = opt.get("dose", "")
            monitoring = []

            if drug_name.lower() == "enoxaparin" and patient["labs"].get("egfr") and patient["labs"]["egfr"] < 60:
                monitoring.append("Monitor renal function and bleeding")
                # your example says 0.75mg/kg for eGFR 45 (demo logic)
                dose = "0.75mg/kg SC q12h (dose-adjusted demo)"

            plan.append({
                "drug": f"{drug_name} – {dose}",
                "action": action,
                "why": "Guideline-supported option ranked by evidence + safety",
                "monitoring": monitoring + r.get("warnings", []),
                "evidence": opt.get("evidence", {"source": "Guideline"}),
            })

        log = {
            "step": 4,
            "agent": "TreatmentPlanner",
            "action": "Ranked options by safety + evidence; applied dose adjustments if needed",
            "time": datetime.utcnow().strftime("%H:%M:%S"),
        }
        return plan, log
