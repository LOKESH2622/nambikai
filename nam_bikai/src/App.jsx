  import React, { useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Download,
  FileSearch,
  HeartPulse,
  Loader2,
  PlayCircle,
  ShieldAlert,
  Timer,
} from "lucide-react";
import "./index.css";
const API_BASE = "http://localhost:8000"; 

const Section = ({ title, icon: Icon, children, right }) => (
  <div className="rounded-2xl border bg-white shadow-sm">
    <div className="flex items-center justify-between px-5 py-4 border-b">
      <div className="flex items-center gap-2">
        <Icon className="w-5 h-5" />
        <h2 className="font-semibold text-lg">{title}</h2>
      </div>
      {right}
    </div>
    <div className="p-5">{children}</div>
  </div>
);

const Badge = ({ tone = "gray", children }) => {
  const map = {
    gray: "bg-gray-100 text-gray-800 border-gray-200",
    green: "bg-green-50 text-green-800 border-green-200",
    yellow: "bg-yellow-50 text-yellow-900 border-yellow-200",
    red: "bg-red-50 text-red-800 border-red-200",
    blue: "bg-blue-50 text-blue-800 border-blue-200",
    purple: "bg-purple-50 text-purple-800 border-purple-200",
  };
  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-full border text-xs font-medium ${map[tone]}`}>
      {children}
    </span>
  );
};

const Tabs = ({ tabs, active, onChange }) => (
  <div className="flex flex-wrap gap-2">
    {tabs.map((t) => (
      <button
        key={t}
        onClick={() => onChange(t)}
        className={`px-3 py-2 rounded-xl border text-sm ${
          active === t ? "bg-black text-white border-black" : "bg-white hover:bg-gray-50"
        }`}
      >
        {t}
      </button>
    ))}
  </div>
);

const Field = ({ label, children, hint }) => (
  <div className="space-y-1">
    <div className="flex items-center justify-between">
      <label className="text-sm font-medium">{label}</label>
      {hint && <span className="text-xs text-gray-500">{hint}</span>}
    </div>
    {children}
  </div>
);

const Input = (props) => (
  <input
    {...props}
    className={`w-full rounded-xl border px-3 py-2 outline-none focus:ring-2 focus:ring-black/10 ${props.className || ""}`}
  />
);

const Textarea = (props) => (
  <textarea
    {...props}
    className={`w-full rounded-xl border px-3 py-2 outline-none focus:ring-2 focus:ring-black/10 ${props.className || ""}`}
  />
);

const Select = (props) => (
  <select
    {...props}
    className={`w-full rounded-xl border px-3 py-2 outline-none focus:ring-2 focus:ring-black/10 ${props.className || ""}`}
  />
);

function downloadJSON(data, filename = "nambikai_result.json") {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

const demoCase = {
  patient_id: "P001",
  age: 58,
  gender: "Male",
  weight_kg: 78,
  chief_complaint: "Chest pain radiating to left arm since 2 hours",
  symptoms_text: "chest pain, diaphoresis, nausea",
  vitals: { bp_sys: 160, bp_dia: 95, hr: 105, spo2: 94, rr: 20 },
  labs: { troponin: 0.8, bnp: 420, creatinine: 1.8, egfr: 45 },
  history: ["hypertension", "ckd_stage3"],
  current_meds_text: "Metformin 500mg BD",
  allergies_text: "",
};

export default function App() {
  const [form, setForm] = useState(demoCase);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const [result, setResult] = useState(null);
  const [activeTab, setActiveTab] = useState("Treatment Plan");

  const tabs = useMemo(
    () => ["Treatment Plan", "Risk Analysis", "Evidence", "Timeline", "Raw JSON"],
    []
  );

  function set(path, value) {
    setForm((prev) => {
      const next = structuredClone(prev);
      const keys = path.split(".");
      let cur = next;
      for (let i = 0; i < keys.length - 1; i++) cur = cur[keys[i]];
      cur[keys[keys.length - 1]] = value;
      return next;
    });
  }

  function validate() {
    const e = {};
    if (!form.patient_id?.trim()) e.patient_id = "Patient ID required";
    if (!form.age || form.age < 1) e.age = "Valid age required";
    if (!form.gender) e.gender = "Gender required";
    if (!form.chief_complaint?.trim()) e.chief_complaint = "Chief complaint required";
    if (!form.vitals?.bp_sys || !form.vitals?.bp_dia) e.bp = "BP required";
    if (!form.vitals?.hr) e.hr = "Heart rate required";
    if (!form.labs?.troponin && form.labs?.troponin !== 0) e.troponin = "Troponin required";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function runAnalyze() {
    if (!validate()) return;

    setLoading(true);
    setResult(null);
    try {
      // Send a clean payload to backend
      const payload = {
        patient_id: form.patient_id,
        age: Number(form.age),
        gender: form.gender,
        weight_kg: Number(form.weight_kg || 0) || null,
        chief_complaint: form.chief_complaint,
        symptoms_text: form.symptoms_text || "",
        vitals: {
          bp_sys: Number(form.vitals.bp_sys),
          bp_dia: Number(form.vitals.bp_dia),
          hr: Number(form.vitals.hr),
          spo2: Number(form.vitals.spo2 || 0) || null,
          rr: Number(form.vitals.rr || 0) || null,
        },
        labs: {
          troponin: Number(form.labs.troponin),
          bnp: form.labs.bnp !== "" ? Number(form.labs.bnp || 0) : null,
          creatinine: form.labs.creatinine !== "" ? Number(form.labs.creatinine || 0) : null,
          egfr: form.labs.egfr !== "" ? Number(form.labs.egfr || 0) : null,
        },
        comorbidities: form.history || [],
        current_meds_text: form.current_meds_text || "",
        allergies_text: form.allergies_text || "",
      };

      const res = await fetch(`${API_BASE}/v1/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || "Request failed");
      }

      const data = await res.json();
      setResult(data);
      setActiveTab("Treatment Plan");
    } catch (err) {
      setResult({
        error: true,
        message:
          err?.message ||
          "Backend not reachable. Start FastAPI at http://127.0.0.1:8000",
      });
      setActiveTab("Raw JSON");
    } finally {
      setLoading(false);
    }
  }

  const missing = result?.missing_data || [];

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-6xl mx-auto p-4 md:p-8 space-y-5">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <HeartPulse className="w-6 h-6" />
              <h1 className="text-2xl font-bold">Nambikai – Cardiology Decision Support</h1>
              <Badge tone="purple">Junior Doctor Assist</Badge>
            </div>
            <p className="text-sm text-gray-600">
              Evidence-based suggestions + transparent reasoning + audit timeline.
            </p>
          </div>

          <div className="flex gap-2">
            <button
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border bg-white hover:bg-gray-50"
              onClick={() => setForm(demoCase)}
            >
              <PlayCircle className="w-4 h-4" />
              Load Demo Case
            </button>
            <button
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-black text-white hover:bg-black/90 disabled:opacity-60"
              onClick={runAnalyze}
              disabled={loading}
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Activity className="w-4 h-4" />}
              Analyze
            </button>
          </div>
        </div>

        {/* Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Input */}
          <div className="space-y-5">
            <Section title="Patient Information" icon={ClipboardList}>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Field label="Patient ID">
                  <Input
                    value={form.patient_id}
                    onChange={(e) => set("patient_id", e.target.value)}
                    placeholder="P001"
                  />
                  {errors.patient_id && <p className="text-xs text-red-600">{errors.patient_id}</p>}
                </Field>
                <Field label="Age">
                  <Input
                    type="number"
                    value={form.age}
                    onChange={(e) => set("age", e.target.value)}
                    placeholder="58"
                  />
                  {errors.age && <p className="text-xs text-red-600">{errors.age}</p>}
                </Field>
                <Field label="Gender">
                  <Select value={form.gender} onChange={(e) => set("gender", e.target.value)}>
                    <option value="">Select</option>
                    <option>Male</option>
                    <option>Female</option>
                    <option>Other</option>
                  </Select>
                  {errors.gender && <p className="text-xs text-red-600">{errors.gender}</p>}
                </Field>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                <Field label="Weight (kg)" hint="optional">
                  <Input
                    type="number"
                    value={form.weight_kg}
                    onChange={(e) => set("weight_kg", e.target.value)}
                    placeholder="78"
                  />
                </Field>
                <Field label="Comorbidities" hint="comma separated or pick">
                  <Input
                    value={form.history.join(", ")}
                    onChange={(e) =>
                      set(
                        "history",
                        e.target.value
                          .split(",")
                          .map((x) => x.trim())
                          .filter(Boolean)
                      )
                    }
                    placeholder="hypertension, ckd_stage3"
                  />
                </Field>
              </div>

              <div className="mt-4">
                <Field label="Chief Complaint">
                  <Textarea
                    rows={2}
                    value={form.chief_complaint}
                    onChange={(e) => set("chief_complaint", e.target.value)}
                    placeholder="Chest pain radiating to left arm since 2 hours"
                  />
                  {errors.chief_complaint && <p className="text-xs text-red-600">{errors.chief_complaint}</p>}
                </Field>
              </div>

              <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                <Field label="Symptoms" hint="free text">
                  <Textarea
                    rows={2}
                    value={form.symptoms_text}
                    onChange={(e) => set("symptoms_text", e.target.value)}
                    placeholder="chest pain, diaphoresis, nausea"
                  />
                </Field>
                <Field label="Current Medications" hint="free text">
                  <Textarea
                    rows={2}
                    value={form.current_meds_text}
                    onChange={(e) => set("current_meds_text", e.target.value)}
                    placeholder="Aspirin 75mg OD, Metformin 500mg BD"
                  />
                </Field>
              </div>

              <div className="mt-4">
                <Field label="Allergies" hint="important">
                  <Input
                    value={form.allergies_text}
                    onChange={(e) => set("allergies_text", e.target.value)}
                    placeholder="Penicillin (rash)"
                  />
                </Field>
              </div>
            </Section>

            <Section title="Vital Signs" icon={Activity}>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                <Field label="BP Sys">
                  <Input
                    type="number"
                    value={form.vitals.bp_sys}
                    onChange={(e) => set("vitals.bp_sys", e.target.value)}
                    placeholder="160"
                  />
                </Field>
                <Field label="BP Dia">
                  <Input
                    type="number"
                    value={form.vitals.bp_dia}
                    onChange={(e) => set("vitals.bp_dia", e.target.value)}
                    placeholder="95"
                  />
                </Field>
                <Field label="HR">
                  <Input
                    type="number"
                    value={form.vitals.hr}
                    onChange={(e) => set("vitals.hr", e.target.value)}
                    placeholder="105"
                  />
                  {errors.hr && <p className="text-xs text-red-600">{errors.hr}</p>}
                </Field>
                <Field label="SpO2" hint="%">
                  <Input
                    type="number"
                    value={form.vitals.spo2}
                    onChange={(e) => set("vitals.spo2", e.target.value)}
                    placeholder="94"
                  />
                </Field>
                <Field label="RR" hint="/min">
                  <Input
                    type="number"
                    value={form.vitals.rr}
                    onChange={(e) => set("vitals.rr", e.target.value)}
                    placeholder="20"
                  />
                </Field>
              </div>
              {(errors.bp || errors.hr) && (
                <div className="mt-3 text-xs text-red-600">
                  {errors.bp || errors.hr}
                </div>
              )}
            </Section>

            <Section title="Labs" icon={FileSearch}>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <Field label="Troponin" hint="required">
                  <Input
                    type="number"
                    value={form.labs.troponin}
                    onChange={(e) => set("labs.troponin", e.target.value)}
                    placeholder="0.8"
                  />
                  {errors.troponin && <p className="text-xs text-red-600">{errors.troponin}</p>}
                </Field>
                <Field label="BNP" hint="optional">
                  <Input
                    type="number"
                    value={form.labs.bnp}
                    onChange={(e) => set("labs.bnp", e.target.value)}
                    placeholder="420"
                  />
                </Field>
                <Field label="Creatinine" hint="optional">
                  <Input
                    type="number"
                    value={form.labs.creatinine}
                    onChange={(e) => set("labs.creatinine", e.target.value)}
                    placeholder="1.8"
                  />
                </Field>
                <Field label="eGFR" hint="ml/min">
                  <Input
                    type="number"
                    value={form.labs.egfr}
                    onChange={(e) => set("labs.egfr", e.target.value)}
                    placeholder="45"
                  />
                </Field>
              </div>
            </Section>
          </div>

          {/* Output */}
          <div className="space-y-5">
            <Section
              title="Results"
              icon={HeartPulse}
              right={
                result && !result.error ? (
                  <div className="flex gap-2">
                    <button
                      className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border bg-white hover:bg-gray-50"
                      onClick={() => downloadJSON(result)}
                    >
                      <Download className="w-4 h-4" />
                      Download JSON
                    </button>
                  </div>
                ) : null
              }
            >
              {!result ? (
                <div className="text-sm text-gray-600">
                  Run <b>Analyze</b> to generate diagnosis, plan, risks, evidence, and timeline.
                </div>
              ) : result.error ? (
                <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
                  <div className="font-semibold flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4" /> Error
                  </div>
                  <p className="mt-1 whitespace-pre-wrap">{result.message}</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Summary row */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div className="rounded-xl border p-3">
                      <div className="text-xs text-gray-500">Diagnosis</div>
                      <div className="font-semibold">{result.diagnosis?.label || "—"}</div>
                      <div className="mt-2 flex gap-2">
                        <Badge tone="blue">Confidence {Math.round((result.diagnosis?.confidence || 0) * 100)}%</Badge>
                        <Badge tone="purple">Grade {result.evidence_grade || "—"}</Badge>
                      </div>
                    </div>
                    <div className="rounded-xl border p-3">
                      <div className="text-xs text-gray-500">Safety</div>
                      <div className="font-semibold">Score {result.safety?.overall_score ?? "—"}/10</div>
                      <div className="mt-2 flex gap-2">
                        <Badge tone={result.safety?.risk_level === "HIGH" ? "red" : result.safety?.risk_level === "MODERATE" ? "yellow" : "green"}>
                          {result.safety?.risk_level || "—"}
                        </Badge>
                        <Badge tone={missing.length ? "yellow" : "green"}>
                          Missing {missing.length}
                        </Badge>
                      </div>
                    </div>
                    <div className="rounded-xl border p-3">
                      <div className="text-xs text-gray-500">Audit</div>
                      <div className="font-semibold">
                        {result.audit?.passed ? "Passed" : "Needs Review"}
                      </div>
                      <div className="mt-2 text-xs text-gray-500">
                        Steps: {result.timeline?.length || 0}
                      </div>
                    </div>
                  </div>

                  {/* Missing data */}
                  {missing.length > 0 && (
                    <div className="rounded-xl border border-yellow-200 bg-yellow-50 p-3 text-sm text-yellow-900 flex gap-2">
                      <AlertTriangle className="w-4 h-4 mt-0.5" />
                      <div>
                        <div className="font-semibold">Missing critical data</div>
                        <div className="mt-1">{missing.join(", ")}</div>
                      </div>
                    </div>
                  )}

                  <Tabs tabs={tabs} active={activeTab} onChange={setActiveTab} />

                  {/* Tabs content */}
                  {activeTab === "Treatment Plan" && (
                    <div className="space-y-3">
                      {(result.plan || []).map((p, idx) => (
                        <div key={idx} className="rounded-xl border p-4">
                          <div className="flex items-start justify-between gap-2">
                            <div className="space-y-1">
                              <div className="font-semibold">
                                {p.action === "ACCEPT" ? (
                                  <span className="inline-flex items-center gap-2">
                                    <CheckCircle2 className="w-4 h-4 text-green-600" />
                                    {p.drug}
                                  </span>
                                ) : p.action === "ACCEPT_WITH_MONITORING" ? (
                                  <span className="inline-flex items-center gap-2">
                                    <AlertTriangle className="w-4 h-4 text-yellow-600" />
                                    {p.drug}
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-2">
                                    <ShieldAlert className="w-4 h-4 text-red-600" />
                                    {p.drug}
                                  </span>
                                )}
                              </div>
                              <div className="text-sm text-gray-600">{p.why}</div>
                              {p.monitoring?.length ? (
                                <div className="text-sm mt-2">
                                  <span className="font-medium">Monitoring:</span>{" "}
                                  {p.monitoring.join("; ")}
                                </div>
                              ) : null}
                            </div>
                            <div className="flex flex-col gap-2 items-end">
                              <Badge tone={p.action === "ACCEPT" ? "green" : p.action === "ACCEPT_WITH_MONITORING" ? "yellow" : "red"}>
                                {p.action}
                              </Badge>
                              <Badge tone="gray">{p.evidence?.source || "Evidence"}</Badge>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {activeTab === "Risk Analysis" && (
                    <div className="space-y-3">
                      {(result.risks || []).map((r, idx) => (
                        <div key={idx} className="rounded-xl border p-4">
                          <div className="flex items-center justify-between">
                            <div className="font-semibold">{r.drug}</div>
                            <Badge tone={r.risk_level === "HIGH" ? "red" : r.risk_level === "MODERATE" ? "yellow" : "green"}>
                              {r.risk_level}
                            </Badge>
                          </div>
                          <div className="mt-2 text-sm text-gray-700">
                            Safety score: <b>{r.safety_score}</b>
                          </div>
                          {!!(r.warnings?.length) && (
                            <ul className="mt-2 text-sm list-disc pl-5 text-gray-700">
                              {r.warnings.map((w, i) => <li key={i}>{w}</li>)}
                            </ul>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {activeTab === "Evidence" && (
                    <div className="space-y-3">
                      {(result.evidence || []).map((e, idx) => (
                        <div key={idx} className="rounded-xl border p-4">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="font-semibold">{e.title}</div>
                              <div className="text-sm text-gray-600">{e.source}</div>
                              <div className="text-sm mt-2 text-gray-700">{e.snippet}</div>
                            </div>
                            <Badge tone="blue">Score {e.score?.toFixed?.(2) ?? e.score}</Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {activeTab === "Timeline" && (
                    <div className="space-y-2">
                      {(result.timeline || []).map((t, idx) => (
                        <div key={idx} className="rounded-xl border p-4">
                          <div className="flex items-center justify-between">
                            <div className="font-semibold flex items-center gap-2">
                              <Timer className="w-4 h-4" />
                              Step {t.step} – {t.agent}
                            </div>
                            <div className="text-xs text-gray-500">{t.time}</div>
                          </div>
                          <div className="text-sm mt-2 text-gray-700">{t.action}</div>
                          {t.flagged ? (
                            <div className="text-sm mt-1 text-yellow-800">
                              <b>Flagged:</b> {t.flagged}
                            </div>
                          ) : null}
                        </div>
                      ))}
                    </div>
                  )}

                  {activeTab === "Raw JSON" && (
                    <pre className="text-xs bg-gray-900 text-gray-100 rounded-xl p-4 overflow-auto max-h-[520px]">
                      {JSON.stringify(result, null, 2)}
                    </pre>
                  )}
                </div>
              )}
            </Section>

            {/* Footer safety */}
            <div className="rounded-2xl border bg-white p-4 text-xs text-gray-600">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 mt-0.5" />
                <div>
                  <b>Clinical note:</b> This tool provides suggestions. Final decisions must be confirmed by a licensed clinician and local protocol.
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* tiny help */}
        <div className="text-xs text-gray-500">
          Backend endpoint expected: <code className="bg-white border px-1.5 py-0.5 rounded">POST {API_BASE}/v1/analyze</code>
        </div>
      </div>
    </div>
  );
}
