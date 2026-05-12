import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000";

const FIELDS = [
  { name: "age",         label: "Age",              unit: "years",  type: "number", min: 1,   max: 120, step: 1,   placeholder: "45" },
  { name: "height",      label: "Height",            unit: "cm",     type: "number", min: 100, max: 250, step: 1,   placeholder: "170" },
  { name: "weight",      label: "Weight",            unit: "kg",     type: "number", min: 20,  max: 300, step: 0.1, placeholder: "70" },
  { name: "ap_hi",       label: "Systolic BP",       unit: "mmHg",   type: "number", min: 60,  max: 300, step: 1,   placeholder: "120" },
  { name: "ap_lo",       label: "Diastolic BP",      unit: "mmHg",   type: "number", min: 40,  max: 200, step: 1,   placeholder: "80" },
];

const SELECT_FIELDS = [
  {
    name: "gender", label: "Biological Sex",
    options: [{ value: "1", label: "Female" }, { value: "2", label: "Male" }]
  },
  {
    name: "cholesterol", label: "Cholesterol Level",
    options: [
      { value: "1", label: "Normal" },
      { value: "2", label: "Above Normal" },
      { value: "3", label: "Well Above Normal" }
    ]
  },
  {
    name: "gluc", label: "Glucose Level",
    options: [
      { value: "1", label: "Normal" },
      { value: "2", label: "Above Normal" },
      { value: "3", label: "Well Above Normal" }
    ]
  },
];

const TOGGLE_FIELDS = [
  { name: "smoke",  label: "Smoker",           icon: "🚬" },
  { name: "alco",   label: "Alcohol Use",       icon: "🍷" },
  { name: "active", label: "Physically Active", icon: "🏃" },
];

function NavBar() {
  const nav = useNavigate();
  const name = localStorage.getItem("hw_name") || "User";
  const logout = () => {
    localStorage.removeItem("hw_token");
    localStorage.removeItem("hw_name");
    nav("/login");
  };
  return (
    <nav className="border-b border-slate-800 bg-slate-900/80 backdrop-blur sticky top-0 z-10">
      <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <svg className="w-5 h-5 text-rose-400" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 21.593c-5.63-5.539-11-10.297-11-14.402 0-3.791 3.068-5.191 5.281-5.191 1.312 0 4.151.501 5.719 4.457 1.59-3.968 4.464-4.447 5.726-4.447 2.54 0 5.274 1.621 5.274 5.181 0 4.069-5.136 8.625-11 14.402z" />
          </svg>
          <span className="font-bold text-white text-sm tracking-wide">HeartWise</span>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-slate-400 text-sm hidden sm:block">Hi, {name}</span>
          <Link to="/history" className="text-slate-400 hover:text-white text-sm transition-colors">History</Link>
          <button onClick={logout} className="text-slate-500 hover:text-rose-400 text-sm transition-colors">Logout</button>
        </div>
      </div>
    </nav>
  );
}

function RiskGauge({ pct, label }) {
  const isHigh = label === "High Risk";
  const clampedPct = Math.max(0, Math.min(100, pct));
  const radius = 70;
  const circumference = Math.PI * radius;
  const dashOffset = circumference * (1 - clampedPct / 100);

  return (
    <div className="flex flex-col items-center">
      <div className="relative">
        <svg width="180" height="100" viewBox="0 0 180 100">
          <path
            d={`M 10 90 A ${radius} ${radius} 0 0 1 170 90`}
            fill="none" stroke="#1e293b" strokeWidth="14" strokeLinecap="round"
          />
          <path
            d={`M 10 90 A ${radius} ${radius} 0 0 1 170 90`}
            fill="none"
            stroke={isHigh ? "#f43f5e" : "#10b981"}
            strokeWidth="14"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            style={{ transition: "stroke-dashoffset 1s ease-out" }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-end pb-1">
          <span className={`text-3xl font-black ${isHigh ? "text-rose-400" : "text-emerald-400"}`}>
            {clampedPct.toFixed(1)}%
          </span>
        </div>
      </div>
      <span
        className={`mt-2 px-4 py-1.5 rounded-full text-sm font-bold tracking-wide ${
          isHigh
            ? "bg-rose-500/15 text-rose-400 border border-rose-500/30"
            : "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
        }`}
      >
        {label}
      </span>
    </div>
  );
}

function ShapBar({ feature, shap, value }) {
  const isPositive = shap >= 0;
  const maxAbs = 0.15;
  const widthPct = Math.min(Math.abs(shap) / maxAbs * 100, 100);
  const labels = {
    age: "Age (days)", height: "Height", weight: "Weight", gender: "Gender",
    ap_hi: "Systolic BP", ap_lo: "Diastolic BP", cholesterol: "Cholesterol",
    gluc: "Glucose", smoke: "Smoking", alco: "Alcohol", active: "Activity", bmi: "BMI"
  };
  return (
    <div className="flex items-center gap-3 py-1.5">
      <span className="text-slate-400 text-xs w-24 shrink-0 truncate">{labels[feature] || feature}</span>
      <div className="flex-1 flex items-center gap-1">
        <div className="flex-1 h-2 bg-slate-800 rounded-full overflow-hidden flex justify-end">
          {!isPositive && (
            <div
              className="h-full rounded-full bg-emerald-500"
              style={{ width: `${widthPct}%`, transition: "width 0.8s ease-out" }}
            />
          )}
        </div>
        <div className="flex-1 h-2 bg-slate-800 rounded-full overflow-hidden flex justify-start">
          {isPositive && (
            <div
              className="h-full rounded-full bg-rose-500"
              style={{ width: `${widthPct}%`, transition: "width 0.8s ease-out" }}
            />
          )}
        </div>
      </div>
      <span className={`text-xs font-mono w-16 text-right ${isPositive ? "text-rose-400" : "text-emerald-400"}`}>
        {shap >= 0 ? "+" : ""}{shap.toFixed(4)}
      </span>
    </div>
  );
}

export default function Dashboard() {
  const [form, setForm] = useState({
    age: "", height: "", weight: "", ap_hi: "", ap_lo: "",
    gender: "1", cholesterol: "1", gluc: "1",
    smoke: 0, alco: 0, active: 1,
  });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const toggleField = (name) =>
    setForm({ ...form, [name]: form[name] === 1 ? 0 : 1 });

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setResult(null);
    setLoading(true);
    try {
      const token = localStorage.getItem("hw_token");
      const payload = {
        age: parseFloat(form.age),
        height: parseFloat(form.height),
        weight: parseFloat(form.weight),
        gender: parseInt(form.gender),
        ap_hi: parseFloat(form.ap_hi),
        ap_lo: parseFloat(form.ap_lo),
        cholesterol: parseInt(form.cholesterol),
        gluc: parseInt(form.gluc),
        smoke: form.smoke,
        alco: form.alco,
        active: form.active,
      };
      const { data } = await axios.post(`${API}/predict`, payload, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setResult(data);
      setTimeout(() => {
        document.getElementById("result-section")?.scrollIntoView({ behavior: "smooth" });
      }, 100);
    } catch (err) {
      if (err.response?.status === 401) {
        localStorage.removeItem("hw_token");
        window.location.href = "/login";
      }
      setError(err.response?.data?.error || "Prediction failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <NavBar />

      <main className="max-w-5xl mx-auto px-4 py-10">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-white">Cardiac Risk Assessment</h1>
          <p className="text-slate-400 text-sm mt-1">
            Enter your health metrics below to receive an AI-powered cardiac risk analysis.
          </p>
        </div>

        <form onSubmit={submit}>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left column - numeric inputs */}
            <div className="lg:col-span-2 space-y-6">
              {/* Vitals card */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
                <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-widest mb-5">
                  Physical Vitals
                </h2>
                <div className="grid grid-cols-2 gap-4">
                  {FIELDS.map((f) => (
                    <div key={f.name}>
                      <label className="block text-xs font-medium text-slate-400 mb-1.5">
                        {f.label}
                        <span className="ml-1 text-slate-600">({f.unit})</span>
                      </label>
                      <input
                        type={f.type}
                        name={f.name}
                        value={form[f.name]}
                        onChange={handleChange}
                        min={f.min}
                        max={f.max}
                        step={f.step}
                        placeholder={f.placeholder}
                        required
                        className="w-full bg-slate-800 border border-slate-700 text-white rounded-lg px-3 py-2.5 text-sm placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-rose-500/40 focus:border-rose-500 transition"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Clinical selects card */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
                <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-widest mb-5">
                  Clinical Indicators
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {SELECT_FIELDS.map((f) => (
                    <div key={f.name}>
                      <label className="block text-xs font-medium text-slate-400 mb-1.5">{f.label}</label>
                      <select
                        name={f.name}
                        value={form[f.name]}
                        onChange={handleChange}
                        className="w-full bg-slate-800 border border-slate-700 text-white rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/40 focus:border-rose-500 transition appearance-none cursor-pointer"
                      >
                        {f.options.map((o) => (
                          <option key={o.value} value={o.value}>{o.label}</option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              </div>

              {/* Lifestyle toggles */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
                <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-widest mb-5">
                  Lifestyle Factors
                </h2>
                <div className="grid grid-cols-3 gap-4">
                  {TOGGLE_FIELDS.map((f) => {
                    const active = form[f.name] === 1;
                    return (
                      <button
                        key={f.name}
                        type="button"
                        onClick={() => toggleField(f.name)}
                        className={`flex flex-col items-center gap-2 py-4 px-3 rounded-xl border transition-all ${
                          active
                            ? "bg-rose-500/10 border-rose-500/40 text-rose-300"
                            : "bg-slate-800 border-slate-700 text-slate-400 hover:border-slate-600"
                        }`}
                      >
                        <span className="text-2xl">{f.icon}</span>
                        <span className="text-xs font-medium text-center leading-tight">{f.label}</span>
                        <span className={`text-xs font-bold ${active ? "text-rose-400" : "text-slate-600"}`}>
                          {active ? "YES" : "NO"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right column - submit + info */}
            <div className="space-y-6">
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
                <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-widest mb-4">
                  Analysis
                </h2>
                <p className="text-slate-500 text-xs leading-relaxed mb-6">
                  Our MLP model analyzes your inputs alongside BMI (auto-calculated) using
                  SHAP explainability to show which factors drive your risk score.
                </p>
                {error && (
                  <div className="mb-4 px-3 py-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs">
                    {error}
                  </div>
                )}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-rose-600 hover:bg-rose-500 active:bg-rose-700 disabled:opacity-50 text-white font-semibold py-3 rounded-xl transition-colors text-sm flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                      </svg>
                      Analyzing…
                    </>
                  ) : (
                    <>
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M12 21.593c-5.63-5.539-11-10.297-11-14.402 0-3.791 3.068-5.191 5.281-5.191 1.312 0 4.151.501 5.719 4.457 1.59-3.968 4.464-4.447 5.726-4.447 2.54 0 5.274 1.621 5.274 5.181 0 4.069-5.136 8.625-11 14.402z" />
                      </svg>
                      Run Analysis
                    </>
                  )}
                </button>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
                <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-widest mb-3">
                  Legend
                </h2>
                <div className="space-y-2 text-xs text-slate-500">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-rose-500 shrink-0" />
                    <span>Increases cardiac risk</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-emerald-500 shrink-0" />
                    <span>Decreases cardiac risk</span>
                  </div>
                </div>
                <p className="text-slate-600 text-xs mt-3 leading-relaxed">
                  Bar width = magnitude of feature impact (SHAP value).
                </p>
              </div>
            </div>
          </div>
        </form>

        {/* Results section */}
        {result && (
          <div id="result-section" className="mt-8 space-y-6 animate-fade-in">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Risk gauge */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 flex flex-col items-center">
                <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-widest mb-6">
                  Risk Score
                </h2>
                <RiskGauge pct={result.risk_percentage} label={result.risk_label} />
                <div className="mt-6 w-full grid grid-cols-2 gap-3">
                  <div className="bg-slate-800 rounded-xl p-3 text-center">
                    <div className="text-xs text-slate-500 mb-1">BMI</div>
                    <div className="text-lg font-bold text-white">{result.bmi}</div>
                  </div>
                  <div className="bg-slate-800 rounded-xl p-3 text-center">
                    <div className="text-xs text-slate-500 mb-1">Risk %</div>
                    <div className={`text-lg font-bold ${result.risk_label === "High Risk" ? "text-rose-400" : "text-emerald-400"}`}>
                      {result.risk_percentage}%
                    </div>
                  </div>
                </div>
              </div>

              {/* SHAP explanation */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
                <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-widest mb-2">
                  Feature Impact (SHAP)
                </h2>
                <p className="text-xs text-slate-600 mb-4">
                  Sorted by absolute impact on prediction.
                </p>
                <div className="flex justify-between text-xs text-slate-600 mb-1 px-0">
                  <span>← Lower risk</span>
                  <span>Higher risk →</span>
                </div>
                <div className="space-y-0.5">
                  {result.shap.map((item) => (
                    <ShapBar
                      key={item.feature}
                      feature={item.feature}
                      shap={item.shap}
                      value={item.value}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Disclaimer */}
            <div className="bg-amber-500/5 border border-amber-500/20 rounded-xl px-5 py-3 flex items-start gap-3">
              <span className="text-amber-400 text-lg mt-0.5">⚠</span>
              <p className="text-amber-300/70 text-xs leading-relaxed">
                This tool is for educational and research purposes only. It is not a substitute for
                professional medical advice, diagnosis, or treatment. Always consult a qualified healthcare provider.
              </p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
