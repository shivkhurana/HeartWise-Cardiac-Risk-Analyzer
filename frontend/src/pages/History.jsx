import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000";

function NavBar() {
  const name = localStorage.getItem("hw_name") || "User";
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
          <Link to="/dashboard" className="text-slate-400 hover:text-white text-sm transition-colors">Dashboard</Link>
        </div>
      </div>
    </nav>
  );
}

export default function History() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetch = async () => {
      try {
        const token = localStorage.getItem("hw_token");
        const { data } = await axios.get(`${API}/history`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setRecords(data.history);
      } catch (err) {
        setError(err.response?.data?.error || "Failed to load history");
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, []);

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <NavBar />
      <main className="max-w-5xl mx-auto px-4 py-10">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">Prediction History</h1>
            <p className="text-slate-400 text-sm mt-1">Your last 20 cardiac risk assessments.</p>
          </div>
          <Link
            to="/dashboard"
            className="bg-rose-600 hover:bg-rose-500 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors"
          >
            New Analysis
          </Link>
        </div>

        {loading && (
          <div className="text-center py-20 text-slate-500">Loading…</div>
        )}
        {error && (
          <div className="px-4 py-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-400 text-sm">{error}</div>
        )}
        {!loading && !error && records.length === 0 && (
          <div className="text-center py-20 text-slate-500">
            <p>No predictions yet.</p>
            <Link to="/dashboard" className="text-rose-400 hover:text-rose-300 mt-2 inline-block text-sm">
              Run your first analysis →
            </Link>
          </div>
        )}

        <div className="space-y-4">
          {records.map((r) => {
            const isHigh = r.risk_label === "High Risk";
            const date = new Date(r.timestamp).toLocaleString();
            return (
              <div key={r._id} className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
                <div className="flex items-center justify-between flex-wrap gap-3">
                  <div className="flex items-center gap-3">
                    <span
                      className={`inline-block px-3 py-1 rounded-full text-xs font-bold ${
                        isHigh
                          ? "bg-rose-500/15 text-rose-400 border border-rose-500/30"
                          : "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                      }`}
                    >
                      {r.risk_label}
                    </span>
                    <span className="text-2xl font-black text-white">{r.risk_percentage}%</span>
                    <span className="text-slate-500 text-sm">BMI: {r.bmi}</span>
                  </div>
                  <span className="text-slate-600 text-xs">{date}</span>
                </div>

                <div className="mt-4 grid grid-cols-3 sm:grid-cols-5 gap-2">
                  {[
                    { label: "Age", value: `${r.inputs.age}y` },
                    { label: "BP", value: `${r.inputs.ap_hi}/${r.inputs.ap_lo}` },
                    { label: "Cholesterol", value: ["—", "Normal", "High", "Very High"][r.inputs.cholesterol] },
                    { label: "Glucose", value: ["—", "Normal", "High", "Very High"][r.inputs.gluc] },
                    { label: "Smoker", value: r.inputs.smoke ? "Yes" : "No" },
                  ].map((item) => (
                    <div key={item.label} className="bg-slate-800 rounded-lg px-3 py-2">
                      <div className="text-slate-500 text-xs">{item.label}</div>
                      <div className="text-white text-sm font-medium mt-0.5">{item.value}</div>
                    </div>
                  ))}
                </div>

                {r.shap && r.shap.length > 0 && (
                  <div className="mt-4">
                    <p className="text-xs text-slate-600 mb-2">Top 3 contributing factors:</p>
                    <div className="flex flex-wrap gap-2">
                      {r.shap.slice(0, 3).map((s) => (
                        <span
                          key={s.feature}
                          className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                            s.shap >= 0
                              ? "bg-rose-500/10 text-rose-400 border border-rose-500/20"
                              : "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                          }`}
                        >
                          {s.feature} ({s.shap >= 0 ? "+" : ""}{s.shap.toFixed(3)})
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}
