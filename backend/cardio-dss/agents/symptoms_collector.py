import re
from datetime import datetime

REQUIRED = ["patient_id", "age", "gender", "chief_complaint", "vitals", "labs"]

class SymptomsCollector:
    def run(self, raw):
        missing = [k for k in REQUIRED if not raw.get(k)]
        if not raw.get("allergies_text"):
            missing.append("allergy_history")

        # normalize symptom tokens (very simple baseline)
        txt = (raw.get("symptoms_text") or "").lower()
        symptoms = [s.strip().replace(" ", "_") for s in re.split(r"[,\n;]+", txt) if s.strip()]

        patient = {
            "patient_id": raw["patient_id"],
            "age": raw["age"],
            "gender": raw["gender"],
            "weight_kg": raw.get("weight_kg"),
            "chief_complaint": raw["chief_complaint"],
            "symptoms": symptoms,
            "vitals": raw["vitals"],
            "labs": raw["labs"],
            "comorbidities": raw.get("comorbidities", []),
            "current_meds_text": raw.get("current_meds_text", ""),
            "allergies_text": raw.get("allergies_text", ""),
            # derived contraindications
            "contraindications": ["renal_impairment"] if (raw.get("labs", {}).get("egfr") and raw["labs"]["egfr"] < 60) else [],
        }

        log = {
            "step": 1,
            "agent": "SymptomsCollector",
            "action": f"Extracted structured patient data; symptoms={len(symptoms)}",
            "flagged": f"Missing: {', '.join(missing)}" if missing else None,
            "time": datetime.utcnow().strftime("%H:%M:%S"),
        }

        return patient, missing, log
