import pandas as pd

# =========================
# 1. LOAD DATA
# =========================
df = pd.read_csv("drop_miss_row.csv")  # hoặc file bạn đang dùng

# =========================
# 2. ĐẾM SỐ NaN
# =========================
missing_count = df["CustomerID"].isnull().sum()

# =========================
# 3. TỶ LỆ %
# =========================
missing_percent = (missing_count / len(df)) * 100

print("Số lượng CustomerID bị thiếu:", missing_count)
print("Tỷ lệ (%):", round(missing_percent, 2))

# =========================
# 4. XEM MỘT VÀI DÒNG BỊ NaN
# =========================
print("\nMột số dòng bị thiếu CustomerID:")
print(df[df["CustomerID"].isnull()].head())