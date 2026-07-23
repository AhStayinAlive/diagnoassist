"""
Canned, realistic sample responses for the DiagnoAssist demo.

Used when the demo is in sample mode (no LLM key, over the daily cap, or the
user toggled "Sample data" in the UI). These let the whole UI stay clickable
for free, with zero API spend and zero abuse surface on a public URL.

Nothing here is patient data — it is illustrative content written for the demo.
"""

# A plausible clinical-assistant reply to a doctor's free-text question.
SAMPLE_CHAT_RESPONSE = (
    "Based on the encounter so far, the leading considerations for a 54-year-old "
    "with exertional chest tightness and dyspnea are:\n\n"
    "1. **Stable angina / ACS** — given the exertional pattern and cardiac risk "
    "factors, obtain a 12-lead ECG and serial troponins before anything else.\n"
    "2. **Costochondritis** — reproducible on palpation; a diagnosis of exclusion "
    "here.\n"
    "3. **GERD** — can mimic anginal pain but should not delay a cardiac workup.\n\n"
    "Suggested next steps: ECG now, troponin at 0h/3h, and document a HEART score. "
    "If pain is ongoing, treat as ACS until ruled out.\n\n"
    "_(Sample response — live AI is rate-limited on this demo. See the banner.)_"
)

# A plausible structured SOAP note extracted from a short dictated transcript.
SAMPLE_TRANSCRIPTION = {
    "subjective": {
        "chiefComplaint": "Exertional chest tightness for 3 days",
        "hpi": (
            "54-year-old presents with a 3-day history of substernal chest "
            "tightness that occurs on exertion and resolves with rest. Associated "
            "with mild shortness of breath. Denies radiation, diaphoresis, nausea, "
            "or syncope. History of hypertension and hyperlipidemia."
        ),
        "ros": {
            "cardiovascular": "Positive for exertional chest tightness and dyspnea.",
            "respiratory": "No cough, no hemoptysis.",
            "constitutional": "No fever, no weight loss.",
        },
    },
    "objective": {
        "vitals": {
            "bloodPressure": "148/92 mmHg",
            "temperature": "36.8 C",
            "pulse": "84 bpm",
            "respiratoryRate": "16 /min",
        },
        "physicalExam": {
            "general": "Alert, well-appearing, in no acute distress. Chest wall "
            "non-tender. Heart regular rate and rhythm, no murmurs. Lungs clear.",
        },
        "labResults": ["Troponin pending", "ECG pending"],
    },
    "assessment": {
        "clinicalImpression": "Exertional chest pain, rule out stable angina / ACS.",
        "differentialDiagnosis": [
            "Stable angina",
            "Acute coronary syndrome",
            "Costochondritis",
            "GERD",
        ],
    },
    "plan": {
        "treatments": [
            "12-lead ECG now",
            "Serial troponin at 0h and 3h",
            "Aspirin 81 mg if no contraindication",
        ],
        "diagnostics": ["Lipid panel", "Consider stress test if initial workup negative"],
        "followUp": "Cardiology referral; return precautions reviewed.",
    },
}
