import sys
import os

import joblib
import numpy as np
import pandas as pd


def load_test_csv(path: str = "clean_data_for_test.csv") -> pd.DataFrame:
    return pd.read_csv(path)


def load_artifacts(model_path: str = "../../model_algorithms/kmeans_model.pkl",
                   scaler_path: str = "scaler.pkl"):
    model = joblib.load(model_path)
    scaler = joblib.load(scaler_path)
    return model, scaler

def assign_clusters(df: pd.DataFrame, scaler, centroids: np.ndarray) -> pd.DataFrame:
    features = ["Recency", "Frequency", "Monetary"]
    X = df[features].astype(float).values
    X_scaled = scaler.transform(X)

    # compute distances to centroids (centroids are in scaled space)
    # distances shape: (n_samples, n_centroids)
    distances = np.linalg.norm(X_scaled[:, None, :] - centroids[None, :, :], axis=2)
    clusters = distances.argmin(axis=1)

    result = df[["CustomerID", "Recency", "Frequency", "Monetary"]].copy()
    result["cluster"] = clusters
    # Map numeric cluster ids to Roman numeral labels (I, II, III, IV, ...)
    roman_labels = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X']
    try:
        n_clusters = int(centroids.shape[0])
    except Exception:
        n_clusters = int(np.max(clusters) + 1)
    labels = roman_labels[:n_clusters]
    mapping = {i: labels[i] if i < len(labels) else str(i) for i in range(n_clusters)}
    result['cluster_label'] = [mapping.get(int(c), str(int(c))) for c in clusters]
    return result


def main(argv):
    artifacts_dir = os.path.join(os.path.dirname(__file__), '..', 'artifacts')
    os.makedirs(artifacts_dir, exist_ok=True)
    try:
        print('[START] Test KMeans')
        path = argv[1] if len(argv) > 1 else os.path.join(os.path.dirname(__file__), '..', '..', 'data', 'clean_data_for_test.csv')
        print(f"[STEP] Loading clean_data_for_test.csv from: {path}")
        df = load_test_csv(path)
        print('[STEP] Scaling using trained scaler')
        model, scaler = load_artifacts(
            model_path=os.path.join(os.path.dirname(__file__), "..", "..", "model_algorithms", "kmeans_model.pkl"),
            scaler_path=os.path.join(artifacts_dir, "scaler.pkl")
        )
        # Load centroids: prefer centroids from the model if available, else load from artifacts/centroids.npy
        if hasattr(model, 'cluster_centers_'):
            centroids = model.cluster_centers_
        else:
            centroids_path = os.path.join(artifacts_dir, 'centroids.npy')
            if os.path.exists(centroids_path):
                centroids = np.load(centroids_path)
            else:
                raise FileNotFoundError(f"Centroids not found in model or artifacts: {centroids_path}")

        print('[STEP] Loading centroids')
        print('[STEP] Predict cluster')
        result = assign_clusters(df, scaler, centroids)
        out_path = os.path.join(os.path.dirname(__file__), '..', '..', 'data', 'result.csv')
        result.to_csv(out_path, index=False)
        print(f"[INFO] Number of customers: {len(result)}")

        # Create a cluster-level summary: count and mean RFM per cluster
        print('[STEP] Creating cluster summary (count, mean Recency/Frequency/Monetary)')
        # Group by the Roman label so outputs show I, II, III, IV
        summary = result.groupby('cluster_label').agg(
            count=('CustomerID', 'count'),
            recency_mean=('Recency', 'mean'),
            frequency_mean=('Frequency', 'mean'),
            monetary_mean=('Monetary', 'mean')
        ).reset_index()
        # percentage of total customers per cluster
        total = len(result)
        if total > 0:
            summary['pct_of_total'] = summary['count'] / total

        summary_path = os.path.join(artifacts_dir, 'kmeans_test_summary.csv')
        summary.to_csv(summary_path, index=False)
        print(f"[INFO] Cluster summary written to: {summary_path}")
        print('[DONE] Test completed')
        status_path = os.path.join(artifacts_dir, 'status_test_kmeans.txt')
        with open(status_path, 'w') as sf:
            sf.write('SUCCESS')
        print('STATUS:SUCCESS')
    except Exception as e:
        print('[ERROR]', str(e))
        status_path = os.path.join(artifacts_dir, 'status_test_kmeans.txt')
        with open(status_path, 'w') as sf:
            sf.write('FAILED')
        print('STATUS:FAILED')


if __name__ == "__main__":
    main(sys.argv)
