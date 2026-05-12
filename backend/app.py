"""
HeartWise - Flask Backend API
Requirements: flask flask-cors pymongo[srv] pyjwt bcrypt scikit-learn shap tensorflow numpy
Place model.h5 and scaler.pkl in the same directory as this file.
"""

import os
import pickle
import datetime
import numpy as np
import jwt
import bcrypt
import shap
import tensorflow as tf
from flask import Flask, request, jsonify
from flask_cors import CORS
from pymongo import MongoClient
from bson import ObjectId
from functools import wraps

app = Flask(__name__)
CORS(app, resources={r"/*": {"origins": "*"}})

# ── Configuration ────────────────────────────────────────────────────────────
app.config["SECRET_KEY"] = os.environ.get("JWT_SECRET", "heartwise-secret-change-in-prod")
MONGO_URI = os.environ.get(
    "MONGO_URI",
    "mongodb+srv://admin:heartwise1234@cluster0.qupokgu.mongodb.net/?appName=Cluster0"
)
TOKEN_EXPIRY_HOURS = 24

# ── MongoDB ──────────────────────────────────────────────────────────────────
client = MongoClient(MONGO_URI)
db = client["heartwise"]
users_col = db["users"]
history_col = db["history"]

users_col.create_index("email", unique=True)

# ── Load ML Artefacts ────────────────────────────────────────────────────────
BASE_DIR = os.path.dirname(os.path.abspath(__file__))

model = tf.keras.models.load_model(os.path.join(BASE_DIR, "model.h5"))

with open(os.path.join(BASE_DIR, "scaler.pkl"), "rb") as f:
    scaler = pickle.load(f)

FEATURE_NAMES = ["age", "height", "weight", "gender", "ap_hi", "ap_lo",
                 "cholesterol", "gluc", "smoke", "alco", "active", "bmi"]

# Build a small background dataset for SHAP (100 zero-mean samples)
_bg = np.zeros((100, len(FEATURE_NAMES)))
explainer = shap.KernelExplainer(
    lambda x: model.predict(x, verbose=0),
    _bg
)

# ── Auth Helpers ─────────────────────────────────────────────────────────────
def generate_token(user_id: str) -> str:
    payload = {
        "sub": user_id,
        "iat": datetime.datetime.utcnow(),
        "exp": datetime.datetime.utcnow() + datetime.timedelta(hours=TOKEN_EXPIRY_HOURS)
    }
    return jwt.encode(payload, app.config["SECRET_KEY"], algorithm="HS256")


def token_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        auth_header = request.headers.get("Authorization", "")
        if not auth_header.startswith("Bearer "):
            return jsonify({"error": "Authorization header missing or malformed"}), 401
        token = auth_header.split(" ", 1)[1]
        try:
            payload = jwt.decode(token, app.config["SECRET_KEY"], algorithms=["HS256"])
            user_id = payload["sub"]
        except jwt.ExpiredSignatureError:
            return jsonify({"error": "Token expired"}), 401
        except jwt.InvalidTokenError:
            return jsonify({"error": "Invalid token"}), 401
        return f(user_id, *args, **kwargs)
    return decorated


# ── Routes ───────────────────────────────────────────────────────────────────

@app.route("/health", methods=["GET"])
def health():
    return jsonify({"status": "ok", "model": "loaded"}), 200


@app.route("/register", methods=["POST"])
def register():
    data = request.get_json(force=True)
    name = (data.get("name") or "").strip()
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    if not name or not email or not password:
        return jsonify({"error": "name, email and password are required"}), 400
    if len(password) < 6:
        return jsonify({"error": "Password must be at least 6 characters"}), 400

    if users_col.find_one({"email": email}):
        return jsonify({"error": "Email already registered"}), 409

    hashed = bcrypt.hashpw(password.encode(), bcrypt.gensalt())
    result = users_col.insert_one({
        "name": name,
        "email": email,
        "password": hashed,
        "created_at": datetime.datetime.utcnow()
    })
    token = generate_token(str(result.inserted_id))
    return jsonify({"token": token, "name": name, "email": email}), 201


@app.route("/login", methods=["POST"])
def login():
    data = request.get_json(force=True)
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    if not email or not password:
        return jsonify({"error": "email and password are required"}), 400

    user = users_col.find_one({"email": email})
    if not user or not bcrypt.checkpw(password.encode(), user["password"]):
        return jsonify({"error": "Invalid credentials"}), 401

    token = generate_token(str(user["_id"]))
    return jsonify({"token": token, "name": user["name"], "email": user["email"]}), 200


@app.route("/predict", methods=["POST"])
@token_required
def predict(user_id):
    data = request.get_json(force=True)

    required = ["age", "height", "weight", "gender", "ap_hi", "ap_lo",
                "cholesterol", "gluc", "smoke", "alco", "active"]
    for field in required:
        if field not in data:
            return jsonify({"error": f"Missing field: {field}"}), 400

    try:
        age_years = float(data["age"])
        height_cm = float(data["height"])
        weight_kg = float(data["weight"])
        gender = float(data["gender"])
        ap_hi = float(data["ap_hi"])
        ap_lo = float(data["ap_lo"])
        cholesterol = float(data["cholesterol"])
        gluc = float(data["gluc"])
        smoke = float(data["smoke"])
        alco = float(data["alco"])
        active = float(data["active"])
    except (ValueError, TypeError) as e:
        return jsonify({"error": f"Invalid numeric value: {e}"}), 400

    # Feature engineering
    age_days = age_years * 365.25
    height_m = height_cm / 100.0
    bmi = weight_kg / (height_m ** 2)

    raw_features = np.array([[age_days, height_cm, weight_kg, gender,
                               ap_hi, ap_lo, cholesterol, gluc,
                               smoke, alco, active, bmi]])

    scaled_features = scaler.transform(raw_features)

    risk_prob = float(model.predict(scaled_features, verbose=0)[0][0])
    risk_pct = round(risk_prob * 100, 2)
    risk_label = "High Risk" if risk_prob >= 0.5 else "Low Risk"

    # SHAP explanation
    shap_values = explainer.shap_values(scaled_features, nsamples=100, l1_reg="aic")
    if isinstance(shap_values, list):
        sv = shap_values[0][0]
    else:
        sv = shap_values[0]

    shap_data = [
        {"feature": FEATURE_NAMES[i], "value": float(raw_features[0][i]), "shap": float(np.array(sv).flatten()[i])}
        for i in range(len(FEATURE_NAMES))
    ]
    shap_data.sort(key=lambda x: abs(x["shap"]), reverse=True)

    record = {
        "user_id": user_id,
        "timestamp": datetime.datetime.utcnow(),
        "inputs": {
            "age": age_years, "height": height_cm, "weight": weight_kg,
            "gender": gender, "ap_hi": ap_hi, "ap_lo": ap_lo,
            "cholesterol": cholesterol, "gluc": gluc, "smoke": smoke,
            "alco": alco, "active": active
        },
        "bmi": round(bmi, 2),
        "risk_percentage": risk_pct,
        "risk_label": risk_label,
        "shap": shap_data
    }
    history_col.insert_one(record)

    return jsonify({
        "risk_percentage": risk_pct,
        "risk_label": risk_label,
        "bmi": round(bmi, 2),
        "shap": shap_data
    }), 200


@app.route("/history", methods=["GET"])
@token_required
def history(user_id):
    records = list(
        history_col.find({"user_id": user_id})
        .sort("timestamp", -1)
        .limit(20)
    )
    result = []
    for r in records:
        r["_id"] = str(r["_id"])
        r["timestamp"] = r["timestamp"].isoformat()
        result.append(r)
    return jsonify({"history": result}), 200


if __name__ == "__main__":
    app.run(debug=True, host="0.0.0.0", port=5000)
