"""
HeartWise - Google Colab Training Script
Run this in Google Colab. After running, download model.h5 and scaler.pkl.
"""

import numpy as np
import pandas as pd
import pickle
from sklearn.preprocessing import StandardScaler
from sklearn.model_selection import train_test_split
import tensorflow as tf
from tensorflow import keras
from tensorflow.keras import layers

np.random.seed(42)
tf.random.set_seed(42)

N = 500

age_days = np.random.randint(365 * 30, 365 * 70, N)
height_cm = np.random.randint(150, 195, N)
weight_kg = np.random.uniform(45, 120, N)
gender = np.random.randint(1, 3, N)            # 1=female, 2=male
ap_hi = np.random.randint(90, 180, N)
ap_lo = np.random.randint(60, 120, N)
cholesterol = np.random.randint(1, 4, N)       # 1=normal, 2=above, 3=well above
glucose = np.random.randint(1, 4, N)
smoke = np.random.randint(0, 2, N)
alco = np.random.randint(0, 2, N)
active = np.random.randint(0, 2, N)

height_m = height_cm / 100.0
bmi = weight_kg / (height_m ** 2)

risk_score = (
    0.3 * ((ap_hi - 90) / 90) +
    0.2 * ((bmi - 18) / 22) +
    0.15 * ((age_days - 365*30) / (365*40)) +
    0.1 * ((cholesterol - 1) / 2) +
    0.1 * ((glucose - 1) / 2) +
    0.05 * smoke +
    0.05 * alco +
    0.05 * (1 - active)
)
risk_score = (risk_score - risk_score.min()) / (risk_score.max() - risk_score.min())
noise = np.random.uniform(-0.15, 0.15, N)
risk_score = np.clip(risk_score + noise, 0, 1)
cardio = (risk_score > 0.5).astype(int)

df = pd.DataFrame({
    "age": age_days,
    "height": height_cm,
    "weight": weight_kg,
    "gender": gender,
    "ap_hi": ap_hi,
    "ap_lo": ap_lo,
    "cholesterol": cholesterol,
    "gluc": glucose,
    "smoke": smoke,
    "alco": alco,
    "active": active,
    "bmi": bmi,
    "cardio": cardio
})

feature_cols = ["age", "height", "weight", "gender", "ap_hi", "ap_lo",
                "cholesterol", "gluc", "smoke", "alco", "active", "bmi"]

X = df[feature_cols].values
y = df["cardio"].values

X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)

scaler = StandardScaler()
X_train_scaled = scaler.fit_transform(X_train)
X_test_scaled = scaler.transform(X_test)

with open("scaler.pkl", "wb") as f:
    pickle.dump(scaler, f)
print("scaler.pkl saved.")

model = keras.Sequential([
    layers.Input(shape=(12,)),
    layers.Dense(32, activation="relu"),
    layers.Dropout(0.3),
    layers.Dense(16, activation="relu"),
    layers.Dense(1, activation="sigmoid")
])

model.compile(
    optimizer=keras.optimizers.Adam(learning_rate=0.001),
    loss="binary_crossentropy",
    metrics=["accuracy", keras.metrics.AUC(name="auc")]
)

model.summary()

history = model.fit(
    X_train_scaled, y_train,
    epochs=60,
    batch_size=32,
    validation_split=0.15,
    callbacks=[
        keras.callbacks.EarlyStopping(patience=10, restore_best_weights=True),
        keras.callbacks.ReduceLROnPlateau(factor=0.5, patience=5)
    ],
    verbose=1
)

loss, acc, auc = model.evaluate(X_test_scaled, y_test, verbose=0)
print(f"\nTest Accuracy: {acc:.4f} | Test AUC: {auc:.4f}")

model.save("model.h5")
print("model.h5 saved.")

print("\nDone. Download model.h5 and scaler.pkl from the Colab file panel.")
