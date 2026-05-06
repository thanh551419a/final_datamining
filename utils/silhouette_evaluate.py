import pandas as pd
import matplotlib.pyplot as plt
from sklearn.cluster import KMeans, AgglomerativeClustering
from sklearn.metrics import silhouette_score, davies_bouldin_score, calinski_harabasz_score
from sklearn.preprocessing import StandardScaler

# =========================
# 1. LOAD DATA
# =========================
df = pd.read_csv("../data/final_data.csv")

# drop nếu có cluster cũ
df = df.loc[:, ~df.columns.str.contains("cluster", case=False)]

X = df[["Recency", "Frequency", "Monetary"]]

# =========================
# 2. SCALE
# =========================
scaler = StandardScaler()
X_scaled = scaler.fit_transform(X)

# =========================
# 3. K = 4
# =========================
k = 4

# =========================
# 4. KMEANS
# =========================
kmeans = KMeans(n_clusters=k, random_state=42, n_init=10)
k_labels = kmeans.fit_predict(X_scaled)

k_sil = silhouette_score(X_scaled, k_labels)
k_db = davies_bouldin_score(X_scaled, k_labels)
k_ch = calinski_harabasz_score(X_scaled, k_labels)   # 🔥 thêm

# =========================
# 5. HIERARCHICAL
# =========================
hier = AgglomerativeClustering(n_clusters=k, linkage='ward')
h_labels = hier.fit_predict(X_scaled)

h_sil = silhouette_score(X_scaled, h_labels)
h_db = davies_bouldin_score(X_scaled, h_labels)
h_ch = calinski_harabasz_score(X_scaled, h_labels)   # 🔥 thêm

# =========================
# 6. PRINT
# =========================
print("=== K = 4 EVALUATION ===")
print(f"KMeans      -> Silhouette: {k_sil:.4f} | DB Index: {k_db:.4f} | CH Index: {k_ch:.2f}")
print(f"Hierarchical-> Silhouette: {h_sil:.4f} | DB Index: {h_db:.4f} | CH Index: {h_ch:.2f}")

# =========================
# 7. SO SÁNH
# =========================
print("\n=== COMPARISON ===")

if k_sil > h_sil:
    print("Silhouette: KMeans tốt hơn")
else:
    print("Silhouette: Hierarchical tốt hơn")

if k_db < h_db:
    print("Davies-Bouldin: KMeans tốt hơn (nhỏ hơn là tốt)")
else:
    print("Davies-Bouldin: Hierarchical tốt hơn (nhỏ hơn là tốt)")

if k_ch > h_ch:
    print("Calinski-Harabasz: KMeans tốt hơn (lớn hơn là tốt)")
else:
    print("Calinski-Harabasz: Hierarchical tốt hơn (lớn hơn là tốt)")

# =========================
# 8. VẼ BIỂU ĐỒ
# =========================
labels = ["KMeans", "Hierarchical"]
sil_scores = [k_sil, h_sil]
db_scores = [k_db, h_db]
ch_scores = [k_ch, h_ch]   # 🔥 thêm

plt.figure(figsize=(18, 6), dpi=300)

# subplot 1: Silhouette
plt.subplot(1, 3, 1)
plt.bar(labels, sil_scores)
plt.title("Silhouette Score (k=4)")
plt.ylabel("Score")

# subplot 2: DB Index
plt.subplot(1, 3, 2)
plt.bar(labels, db_scores)
plt.title("Davies-Bouldin Index (k=4)")
plt.ylabel("Score (lower is better)")

# subplot 3: CH Index 🔥 thêm
plt.subplot(1, 3, 3)
plt.bar(labels, ch_scores)
plt.title("Calinski-Harabasz Index (k=4)")
plt.ylabel("Score (higher is better)")

plt.tight_layout()
plt.savefig("evaluation_k4_4k.png", dpi=300)
plt.show()
df['cluster_kmeans'] = k_labels
df.groupby('cluster_kmeans')[["Recency","Frequency","Monetary"]].mean()
print("\nĐã lưu ảnh: evaluation_k4_4k.png")