from flask import Flask, request, jsonify
from flask_cors import CORS
import joblib
import pandas as pd

app    = Flask(__name__)
CORS(app)

model  = joblib.load('player_recommendation_model.pkl')
scaler = joblib.load('player_scaler.pkl')

POSITION_MAP = {'GK': 0, 'CB': 1, 'CM': 2, 'FW': 3}

FEATURES = [
    'position_encoded', 'matches_played', 'wins', 'goals', 'assists',
    'goal_difference', 'total_points', 'is_available_today',
    'days_since_last_match', 'already_in_team', 'team_needs_position',
    'experience_level', 'reliability_score', 'form_last_5'
]


def safe_bool(val):
    return 1 if val is True or val == "true" or val == 1 else 0


@app.route('/ml/recommend-players', methods=['POST'])
def recommend_players():
    try:
        body    = request.get_json()
        players = body.get('players', [])
        print(f"\nREQUEST: {len(players)} players for team #{body.get('teamId')}")

        results = []

        for p in players:
            username = p.get("username", "player")
            avatar   = (p.get("avatar") or
                        f"https://api.dicebear.com/7.x/avataaars/png?seed={username}")

            # ── Features exactement dans le même ordre que l'entraînement ──
            row = pd.DataFrame([{
                'position_encoded':      POSITION_MAP.get(p.get('position', 'CM'), 2),
                'matches_played':        int(p.get('matchesPlayed', 0)),
                'wins':                  int(p.get('wins', 0)),
                'goals':                 int(p.get('goals', 0)),
                'assists':               int(p.get('assists', 0)),
                'goal_difference':       int(p.get('goalDifference', 0)),
                'total_points':          int(p.get('totalPoints', 0)),
                'is_available_today':    safe_bool(p.get('isAvailableToday', True)),
                'days_since_last_match': int(p.get('daysSinceLastMatch', 30)),
                'already_in_team':       0,
                'team_needs_position':   safe_bool(p.get('teamNeedsPosition', True)),
                'experience_level':      int(p.get('experienceLevel', 1)),
                'reliability_score':     float(p.get('reliabilityScore', 3.0)),
                'form_last_5':           int(p.get('formLast5', 2)),
            }], columns=FEATURES)

            scaled = scaler.transform(row)
            prob   = float(model.predict_proba(scaled)[0][1])
            score  = round(prob * 100, 2)

            print(f"  {username:<20} "
                  f"pos={p.get('position','?'):<3} "
                  f"pts={p.get('totalPoints',0):<4} "
                  f"rel={p.get('reliabilityScore',0):<5} "
                  f"exp={p.get('experienceLevel',1):<2} "
                  f"→ {score}%")

            results.append({
                "userId":      p.get("userId"),
                "username":    username,
                "position":    p.get("position", "CM"),
                "score":       score,
                "recommended": score >= 40,
                "avatar":      avatar,
                "stats": {
                    "matchesPlayed":   p.get("matchesPlayed", 0),
                    "wins":            p.get("wins", 0),
                    "totalPoints":     p.get("totalPoints", 0),
                    "reliabilityScore": p.get("reliabilityScore", 0),
                    "experienceLevel": p.get("experienceLevel", 1),
                }
            })

        results.sort(key=lambda x: x["score"], reverse=True)

        recommended = [r for r in results if r["recommended"]]
        others      = [r for r in results if not r["recommended"]]

        print(f"\n  → Recommandés : {len(recommended)}")
        print(f"  → Autres       : {len(others)}")

        return jsonify({
            "teamId":      body.get("teamId"),
            "total":       len(results),
            "recommended": results[:10],
            "model":       type(model).__name__ + " v2.0"
        })

    except Exception as e:
        import traceback
        print("ERROR:", traceback.format_exc())
        return jsonify({"error": str(e)}), 500


@app.route('/ml/health', methods=['GET'])
def health():
    return jsonify({
        'status': 'ok',
        'model':  type(model).__name__,
        'features': len(FEATURES)
    })


if __name__ == '__main__':
    print(" Flask ML API — http://127.0.0.1:5001")
    app.run(debug=True, port=5001)