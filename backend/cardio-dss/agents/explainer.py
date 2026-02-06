from datetime import datetime

class Explainer:
    def run(self, patient, evidence_pkg, plan, risks):
        dx = evidence_pkg["diagnosis"]["label"]
        conf = int(evidence_pkg["diagnosis"]["confidence"] * 100)

        lines = []
        lines.append(f"🏥 DIAGNOSIS: {dx}")
        lines.append(f"📊 CONFIDENCE: {conf}%")
        lines.append("")
        lines.append("📋 RECOMMENDED TREATMENT PLAN:")
        for i, p in enumerate(plan, 1):
            icon = "✅" if p["action"] == "ACCEPT" else "⚠️" if p["action"] == "ACCEPT_WITH_MONITORING" else "❌"
            lines.append(f"{i}. {icon} {p['drug']}")
            lines.append(f"   WHY: {p['why']}")
            if p.get("monitoring"):
                lines.append(f"   MONITORING: {', '.join(p['monitoring'])}")
            src = (p.get("evidence") or {}).get("source", "Guideline")
            lines.append(f"   EVIDENCE: {src}")
            lines.append("")

        log = {
            "step": 5,
            "agent": "Explainer",
            "action": f"Generated clinician-friendly explanation for {len(plan)} items",
            "time": datetime.utcnow().strftime("%H:%M:%S"),
        }
        return "\n".join(lines), log
