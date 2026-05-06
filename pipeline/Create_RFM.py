import pandas as pd

# =========================
# 1. LOAD DATA
# =========================
df = pd.read_csv("../data/data_initial_train.csv")

print("Shape:", df.shape)

# =========================
# 2. CHUYỂN ĐỔI KIỂU DỮ LIỆU
# =========================
df["InvoiceDate"] = pd.to_datetime(df["InvoiceDate"], errors="coerce")
df["Quantity"] = pd.to_numeric(df["Quantity"], errors="coerce")
df["Price"] = pd.to_numeric(df["Price"], errors="coerce")

# =========================
# 3. TẠO TOTAL PRICE
# =========================
df["TotalPrice"] = df["Quantity"] * df["Price"]

# =========================
# 4. XÓA CustomerID NULL (nếu còn)
# =========================
df = df.dropna(subset=["CustomerID"])

# =========================
# 5. TẠO NGÀY THAM CHIẾU
# =========================
ref_date = df["InvoiceDate"].max() + pd.Timedelta(days=1)

# =========================
# 6. TÍNH RFM
# =========================
rfm = df.groupby("CustomerID").agg(
    Recency=("InvoiceDate", lambda x: (ref_date - x.max()).days),
    Frequency=("Invoice", "nunique"),
    Monetary=("TotalPrice", "sum")
).reset_index()

# =========================
# 7. KIỂM TRA
# =========================
print("\nRFM sample:")
print(rfm.head())

print("\nShape RFM:", rfm.shape)

# =========================
# 8. LƯU FILE
# =========================
rfm.to_csv("../data/rfm_data.csv", index=False)

print("\nĐã lưu file: rfm_data.csv")