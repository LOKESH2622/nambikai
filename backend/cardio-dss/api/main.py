import sys
from pathlib import Path
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
from datetime import datetime

# Add parent directory to path for imports
sys.path.insert(0, str(Path(__file__).parent.parent))

from agents.symptoms_collector import SymptomsCollector
from agents.evidence_retriever import EvidenceRetriever
from agents.risk_checker import RiskChecker
from agents.treatment_planner import TreatmentPlanner
from agents.explainer import Explainer
from agents.timeline import Timeline

app = FastAPI(title="Nambikai Cardio DSS", version="1.0")

# Enable CORS for frontend communication
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allow all origins (adjust in production)
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------- Request مدل ----------
class Vitals(BaseModel):
    bp_sys: int
    bp_dia: int
    hr: int
    spo2: Optional[int] = None
    rr: Optional[int] = None

class Labs(BaseModel):
    troponin: float
    bnp: Optional[float] = None
    creatinine: Optional[float] = None
    egfr: Optional[float] = None

class AnalyzeRequest(BaseModel):
    patient_id: str
    age: int
    gender: str
    weight_kg: Optional[float] = None
    chief_complaint: str
    symptoms_text: str = ""
    vitals: Vitals
    labs: Labs
    comorbidities: List[str] = []
    current_meds_text: str = ""
    allergies_text: str = ""

# ---------- Orchestrator ----------
symptoms_agent = SymptomsCollector()
evidence_agent = EvidenceRetriever()   # RAG inside
risk_agent = RiskChecker()
plan_agent = TreatmentPlanner()
explain_agent = Explainer()
timeline_agent = Timeline()

# Health check endpoint
@app.get("/health")
def health():
    return {"status": "ok", "service": "Nambikai Cardio DSS"}

@app.post("/v1/analyze")
def analyze(req: AnalyzeRequest):
    try:
        t0 = datetime.utcnow()

        timeline = []

        # 1) SymptomsCollector
        patient, missing, log1 = symptoms_agent.run(req.model_dump())
        timeline.append(log1)

        # 2) EvidenceRetriever
        evidence_pkg, log2 = evidence_agent.run(patient)
        timeline.append(log2)

        # 3) RiskChecker
        risks, log3 = risk_agent.run(evidence_pkg["treatment_options"], patient)
        timeline.append(log3)

        # 4) TreatmentPlanner
        plan, log4 = plan_agent.run(evidence_pkg, risks, patient)
        timeline.append(log4)

        # 5) Explainer
        explanation, log5 = explain_agent.run(patient, evidence_pkg, plan, risks)
        timeline.append(log5)

        # 6) Timeline Agent finalize
        audit = timeline_agent.finalize(timeline, started_at=t0)

        return {
            "patient_id": patient["patient_id"],
            "missing_data": missing,
            "diagnosis": evidence_pkg["diagnosis"],
            "evidence_grade": evidence_pkg.get("evidence_grade", "A"),
            "plan": plan,
            "risks": risks,
            "evidence": evidence_pkg.get("evidence", []),
            "safety": {
                "overall_score": audit["overall_safety_score"],
                "risk_level": audit["overall_risk_level"],
            },
            "timeline": audit["timeline"],
            "audit": {
                "passed": audit["audit_passed"],
                "decision_quality": audit["decision_quality"],
            },
            "explanation_text": explanation,
        }
    except Exception as e:
        import traceback
        return {
            "error": True,
            "message": str(e),
            "traceback": traceback.format_exc()
        }
