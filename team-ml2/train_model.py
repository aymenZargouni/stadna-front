# train_model.py — VERSION FINALE AVEC ZONE GRISE
import numpy as np
import pandas as pd
import joblib
from sklearn.ensemble import GradientBoostingClassifier
from sklearn.model_selection import train_test_split, cross_val_score
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import classification_report, f1_score
import matplotlib.pyplot as plt

np.random.seed(42)
N = 4000

print("Génération des données avec zone grise...")

# ── Générer 4 profils distincts avec chevauchement ───────────s
# Profil 0 : Débutant (matches 0-5)
# Profil 1 : Intermédiaire (matches 5-15)
# Profil 2 : Expérimenté (matches 15-25)
# Profil 3 : Expert (matches 25-30)

profiles = np.random.choice([0, 1, 2, 3], N, p=[0.30, 0.35, 0.25, 0.10])

matches_played = np.where(profiles == 0, np.random.randint(0,  6, N),
                 np.where(profiles == 1, np.random.randint(5, 16, N),
                 np.where(profiles == 2, np.random.randint(15, 26, N),
                                         np.random.randint(25, 31, N))))

# Win rate selon profil — avec chevauchement intentionnel
base_win_rate = np.where(profiles == 0, np.random.uniform(0.0, 0.45, N),
                np.where(profiles == 1, np.random.uniform(0.2, 0.65, N),
                np.where(profiles == 2, np.random.uniform(0.4, 0.85, N),
                                         np.random.uniform(0.6, 1.00, N))))

wins        = np.clip(np.round(base_win_rate * matches_played).astype(int),
                      0, matches_played)
total_points = wins * 3 + np.random.randint(0, 3, N)
goals        = np.random.randint(0, 20, N)
assists      = np.random.randint(0, 15, N)
goal_diff    = np.random.randint(-10, 20, N)
is_available = np.random.choice([0, 1], N, p=[0.2, 0.8])
days_since   = np.random.randint(0, 60, N)
team_needs   = np.random.choice([0, 1], N, p=[0.4, 0.6])
experience   = np.clip(matches_played // 5 + 1, 1, 5)

win_rate = np.zeros(N)
mask = matches_played > 0
win_rate[mask] = wins[mask] / matches_played[mask]

reliability = np.clip(
    win_rate * 4.0 +
    np.clip(total_points, 0, 30) / 30.0 * 3.0 +
    np.clip(matches_played, 0, 10) / 10.0 * 3.0,
    0, 10
)
reliability = np.round(reliability + np.random.normal(0, 0.3, N), 1)
reliability = np.clip(reliability, 0, 10)
form_last5  = np.clip(np.round(win_rate * 5).astype(int), 0, 5)

# ── Label basé sur profil + aléatoire dans la zone grise ─────
# Débutant     → 15% recommandé
# Intermédiaire → 45% recommandé  (zone grise)
# Expérimenté  → 75% recommandé
# Expert       → 92% recommandé
proba_recommend = np.where(profiles == 0, 0.15,
                  np.where(profiles == 1, 0.45,
                  np.where(profiles == 2, 0.75,
                                          0.92)))

# Ajuster selon win_rate individuel
proba_recommend = np.clip(
    proba_recommend + (win_rate - 0.4) * 0.3 + (is_available - 0.8) * 0.1,
    0.05, 0.97
)

# Label probabiliste → vraie incertitude
label = np.array([
    np.random.choice([0, 1], p=[1 - p, p])
    for p in proba_recommend
])

print(f"  Recommandés     : {label.sum()} ({label.mean()*100:.1f}%)")
print(f"  Non recommandés : {(label==0).sum()} ({(label==0).mean()*100:.1f}%)")
print(f"  Débutants       : {(profiles==0).sum()} | "
      f"Intermédiaires : {(profiles==1).sum()} | "
      f"Expérimentés : {(profiles==2).sum()} | "
      f"Experts : {(profiles==3).sum()}")

df = pd.DataFrame({
    'position_encoded':      np.random.choice([0, 1, 2, 3], N),
    'matches_played':        matches_played,
    'wins':                  wins,
    'goals':                 goals,
    'assists':               assists,
    'goal_difference':       goal_diff,
    'total_points':          total_points,
    'is_available_today':    is_available,
    'days_since_last_match': days_since,
    'already_in_team':       np.zeros(N, dtype=int),
    'team_needs_position':   team_needs,
    'experience_level':      experience,
    'reliability_score':     reliability,
    'form_last_5':           form_last5,
    'label':                 label
})

FEATURES = [
    'position_encoded', 'matches_played', 'wins', 'goals', 'assists',
    'goal_difference', 'total_points', 'is_available_today',
    'days_since_last_match', 'already_in_team', 'team_needs_position',
    'experience_level', 'reliability_score', 'form_last_5'
]

X = df[FEATURES]
y = df['label']

X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.25, random_state=42, stratify=y
)

scaler = StandardScaler()
X_train_s = scaler.fit_transform(X_train)
X_test_s  = scaler.transform(X_test)

# ── Modèle très régularisé ────────────────────────────────────
model = GradientBoostingClassifier(
    n_estimators=100,
    learning_rate=0.05,
    max_depth=2,           # très peu profond
    min_samples_leaf=30,   # feuilles larges
    subsample=0.7,
    max_features='sqrt',
    random_state=42
)

model.fit(X_train_s, y_train)
y_pred = model.predict(X_test_s)

f1 = f1_score(y_test, y_pred)
cv = cross_val_score(model, X_train_s, y_train, cv=5, scoring='f1')

print(f"\n  F1 Score : {f1:.4f}  (idéal : 0.68–0.85)")
print(f"  CV F1    : {cv.mean():.4f} ± {cv.std():.4f}")
print(f"\n{classification_report(y_test, y_pred)}")

if f1 > 0.90:
    print("⚠️  Encore overfit — le bruit probabiliste n'est pas assez fort")
elif f1 < 0.60:
    print("⚠️  Modèle trop faible")
else:
    print("✅  Modèle bien calibré")

joblib.dump(model,  'player_recommendation_model.pkl')
joblib.dump(scaler, 'player_scaler.pkl')
print("\nModèle + Scaler sauvegardés")

# ── Test discrimination ───────────────────────────────────────
print("\nTest discrimination (valeurs réelles Spring Boot) :")
test_players = pd.DataFrame([
    # Nouveau sans historique → fallback: matches=2, wins=1, pts=3
    [2,  2,  1,  0,  1,  0,  3,  1, 28, 0, 1, 1, 2.9, 3],
    # Débutant actif
    [2,  5,  2,  2,  1,  2,  6,  1, 18, 0, 0, 1, 3.5, 2],
    # Intermédiaire — zone grise
    [2,  8,  4,  4,  3,  4, 12,  1, 12, 0, 1, 2, 5.2, 3],
    # Intermédiaire bon
    [1, 12,  7,  6,  5,  8, 21,  1,  7, 0, 1, 3, 6.8, 4],
    # Expérimenté
    [1, 18, 12, 10,  7, 12, 36,  1,  3, 0, 1, 4, 8.2, 4],
    # Expert
    [1, 27, 20, 16, 11, 19, 60,  1,  1, 0, 1, 5, 9.7, 5],
], columns=FEATURES)

test_scaled = scaler.transform(test_players)
probas = model.predict_proba(test_scaled)[:, 1]

labels_test = [
    'Nouveau (fallback)',
    'Débutant actif',
    'Intermédiaire',
    'Inter. bon',
    'Expérimenté',
    'Expert',
]
print()
for lbl, prob in zip(labels_test, probas):
    filled = int(prob * 40)
    bar    = '█' * filled + '░' * (40 - filled)
    flag   = '✅' if prob >= 0.5 else '❌'
    print(f"  {lbl:22s} {bar} {prob*100:5.1f}%  {flag}")

# ── Feature importance ────────────────────────────────────────
if hasattr(model, 'feature_importances_'):
    plt.figure(figsize=(10, 6))
    imp    = pd.Series(model.feature_importances_, index=FEATURES).sort_values()
    colors = ['#10b981' if v > imp.median() else '#64748b' for v in imp]
    imp.plot(kind='barh', color=colors, edgecolor='none')
    plt.title('Feature Importance — GradientBoosting calibré')
    plt.tight_layout()
    plt.savefig('feature_importance.png', dpi=150)

print("\nRelancez : python flask_api.py")