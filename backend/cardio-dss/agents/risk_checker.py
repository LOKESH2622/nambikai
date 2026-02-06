from datetime import datetime

class RiskChecker:
    def run(self, options, patient):
        egfr = patient["labs"].get("egfr")
        current_meds = (patient.get("current_meds_text") or "").lower()

        risks_out = []
        overall_risk = "LOW"

        for opt in options:
            drug = opt["drug"].lower()
            warnings = []
            risk_level = "LOW"
            safety_score = 9.2

            # renal dosing check
            if "enoxaparin" in drug and egfr is not None and egfr < 60:
                warnings.append(f"Renal function reduced (eGFR {egfr}); consider dose adjustment/monitoring")
                risk_level = "MODERATE"
                safety_score = 7.5

            # example drug-drug warning
            if "aspirin" in drug and "warfarin" in current_meds:
                warnings.append("Aspirin + warfarin → increased bleeding risk")
                risk_level = "MODERATE"
                safety_score = min(safety_score, 7.0)

            # absolute contraindication example
            if "nsaid" in drug and "renal_impairment" in patient.get("contraindications", []):
                warnings.append("NSAIDs contraindicated in renal impairment")
                risk_level = "HIGH"
                safety_score = 3.5

            risks_out.append({
                "drug": opt["drug"],
                "risk_level": risk_level,
                "safety_score": safety_score,
                "warnings": warnings,
            })

            if risk_level == "HIGH":
                overall_risk = "HIGH"
            elif risk_level == "MODERATE" and overall_risk != "HIGH":
                overall_risk = "MODERATE"

        log = {
            "step": 3,
            "agent": "RiskChecker",
            "action": f"Checked {len(options)} options; overall_risk={overall_risk}",
            "risk_level": overall_risk,
            "time": datetime.utcnow().strftime("%H:%M:%S"),
        }
        return risks_out, log
