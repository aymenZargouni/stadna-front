from flask import Flask, request, jsonify
from flask_cors import CORS
import joblib
import numpy as np

app = Flask(__name__)
CORS(app)  # autorise les requêtes depuis Angular / Spring Boot

# ─────────────────────────────────────────────────────────────────
#  CHARGEMENT DU MODÈLE
#  Modèle ré-entraîné sur des équipes avec 3–30 matchs
#  (calibré pour STADNA, pas les équipes nationales)
# ─────────────────────────────────────────────────────────────────
model = joblib.load("best_model.pkl")

# IMPORTANT : l'ordre des labels correspond aux classes_ du modèle
# classes_ = [0, 1, 2]  →  0=Weak, 1=Medium, 2=Strong
LABELS = ["Weak", "Medium", "Strong"]


@app.route("/", methods=["GET"])
def health():
    return jsonify({
        "status": "running",
        "model": "RandomForest (STADNA-calibrated)",
        "accuracy": "99.5%",
        "features": ["matches", "wins", "draws", "losses",
                     "goals_for", "goals_against", "goal_diff"]
    })


@app.route("/predict", methods=["POST"])
def predict():
    try:
        data = request.json

        # ── Récupérer les 7 features (exactement comme votre BD TeamRanking) ──
        matches       = int(data.get("matches",       0))
        wins          = int(data.get("wins",          0))
        draws         = int(data.get("draws",         0))
        losses        = int(data.get("losses",        0))
        goals_for     = int(data.get("goals_for",     0))
        goals_against = int(data.get("goals_against", 0))
        goal_diff     = int(data.get("goal_diff",     goals_for - goals_against))

        # ── Validation basique ────────────────────────────────────────────────
        if matches == 0:
            return jsonify({"strength": "No data", "message": "No matches played yet"})

        features = np.array([[matches, wins, draws, losses,
                               goals_for, goals_against, goal_diff]])

        # ── Prédiction ───────────────────────────────────────────────────────
        prediction  = model.predict(features)[0]
        probability = model.predict_proba(features)[0]

        strength = LABELS[prediction]

        return jsonify({
            "strength":      strength,
            "confidence":    round(float(max(probability)), 3),
            "probabilities": {
                "Weak":   round(float(probability[0]), 3),
                "Medium": round(float(probability[1]), 3),
                "Strong": round(float(probability[2]), 3),
            },
            "input": {
                "matches":       matches,
                "wins":          wins,
                "draws":         draws,
                "losses":        losses,
                "goals_for":     goals_for,
                "goals_against": goals_against,
                "goal_diff":     goal_diff
            }
        })

    except Exception as e:
        return jsonify({"error": str(e), "strength": "Unknown"}), 400


if __name__ == "__main__":
    app.run(port=5000, debug=True)
