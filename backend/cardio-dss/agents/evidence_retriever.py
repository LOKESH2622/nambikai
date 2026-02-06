from datetime import datetime
from rag.retriever import retrieve_guideline_snippets

class EvidenceRetriever:
    def classify(self, patient):
        # super simple baseline classifier (replace with LLM later)
        troponin = patient["labs"].get("troponin")
        chest_pain = "chest_pain" in patient["symptoms"] or "chest" in patient["chief_complaint"].lower()
        if troponin and troponin > 0.04 and chest_pain:
            return {"label": "NSTEMI", "confidence": 0.85}
        return {"label": "Undifferentiated chest pain", "confidence": 0.55}

    def run(self, patient):
        diagnosis = self.classify(patient)
        condition = diagnosis["label"]

        # RAG search
        evidence = retrieve_guideline_snippets(query=f"{condition} treatment first line antiplatelet anticoagulation statin",
                                             k=5)

        # Treatment options can be built from:
        # 1) guideline snippets + extraction (LLM)
        # 2) local curated drug CSV rules (recommended)
        # Here: hard-coded minimal cardiology plan demo
        egfr = patient["labs"].get("egfr")
        tx = [
            {
                "drug": "Aspirin",
                "dose": "300mg loading, then 75-100mg daily",
                "route": "Oral",
                "evidence": {"source": "ACC/AHA guideline snippet"},
                "renal_adjustment": "None",
            },
            {
                "drug": "Atorvastatin",
                "dose": "80mg daily",
                "route": "Oral",
                "evidence": {"source": "High-intensity statin evidence"},
                "renal_adjustment": "None",
            },
            {
                "drug": "Enoxaparin",
                "dose": "1mg/kg SC q12h",
                "route": "SC",
                "evidence": {"source": "ACS anticoagulation guidance"},
                "renal_adjustment": "Reduce if eGFR <30",
                "patient_egfr": egfr,
            },
        ]

        log = {
            "step": 2,
            "agent": "EvidenceRetriever",
            "action": f"Classified condition={condition}; retrieved {len(evidence)} evidence snippets",
            "time": datetime.utcnow().strftime("%H:%M:%S"),
        }

        return {
            "diagnosis": diagnosis,
            "evidence_grade": "A",
            "treatment_options": tx,
            "evidence": evidence,
        }, log
