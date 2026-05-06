import json
import sys
import os

import joblib
import numpy as np
import pandas as pd
from sklearn.cluster import KMeans
from sklearn.preprocessing import StandardScaler


def load_clean_csv(path: str = "clean_data_for_train.csv") -> pd.DataFrame:
    df = pd.read_csv(path)
    return df


def compute_q1_q3(df: pd.DataFrame, cols):
    params = {}
    for c in cols:
        q1 = float(df[c].quantile(0.25))
        q3 = float(df[c].quantile(0.75))
        params[c] = {"Q1": q1, "Q3": q3}
    return params


def train_and_save(df: pd.DataFrame, features, k=4):
    X = df[features].astype(float).values

    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X)

    kmeans = KMeans(n_clusters=k, random_state=42, n_init=10)
    kmeans.fit(X_scaled)

    # Save artifacts
    joblib.dump(scaler, "scaler.pkl")
    joblib.dump(kmeans, "kmeans_model.pkl")
    np.save("centroids.npy", kmeans.cluster_centers_)

    return scaler, kmeans


def main(argv):
    artifacts_dir = os.path.join(os.path.dirname(__file__), '..', 'artifacts')
    os.makedirs(artifacts_dir, exist_ok=True)
    try:
        print('[START] Retrain KMeans')
        path = argv[1] if len(argv) > 1 else os.path.join(os.path.dirname(__file__), '..', '..', 'data', 'clean_data_for_train.csv')
        print(f"[STEP] Loading clean_data_for_train.csv from: {path}")
        df = load_clean_csv(path)
        features = ["Recency", "Frequency", "Monetary"]

        print('[STEP] Scaling data')
        print('[STEP] Computing Q1 Q3')
        params = compute_q1_q3(df, features)
        params_path = os.path.join(artifacts_dir, 'model_params.json')
        with open(params_path, "w") as f:
            json.dump(params, f, indent=2)
        print('[STEP] Saving Q1 Q3')

        print('[STEP] Training KMeans')
        scaler, kmeans = train_and_save(df, features, k=4)

        # move artifacts into artifacts folder
        shutil_scaler = os.path.join(artifacts_dir, 'scaler.pkl')
        shutil_kmeans = os.path.join(artifacts_dir, 'kmeans_model.pkl')
        shutil_centroids = os.path.join(artifacts_dir, 'centroids.npy')
        # overwrite if exists
        import shutil
        if os.path.exists('scaler.pkl'):
            shutil.move('scaler.pkl', shutil_scaler)
            print('[STEP] Saving model: scaler.pkl')
        if os.path.exists('kmeans_model.pkl'):
            shutil.move('kmeans_model.pkl', shutil_kmeans)
            print('[STEP] Saving model: kmeans_model.pkl')
        if os.path.exists('centroids.npy'):
            shutil.move('centroids.npy', shutil_centroids)
            print('[STEP] Saving centroids: centroids.npy')

        print('[DONE] Retrain completed')
        status_path = os.path.join(artifacts_dir, 'status_retrain_kmeans.txt')
        with open(status_path, 'w') as sf:
            sf.write('SUCCESS')
        print('STATUS:SUCCESS')
    except Exception as e:
        print('[ERROR]', str(e))
        status_path = os.path.join(artifacts_dir, 'status_retrain_kmeans.txt')
        with open(status_path, 'w') as sf:
            sf.write('FAILED')
        print('STATUS:FAILED')


if __name__ == "__main__":
    main(sys.argv)
