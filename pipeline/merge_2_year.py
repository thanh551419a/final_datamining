import pandas as pd

# =========================
# 1. LOAD + MERGE
# =========================
file = "raw_input.xlsx"

df1 = pd.read_excel(file, sheet_name="Year 2009-2010")
df2 = pd.read_excel(file, sheet_name="Year 2010-2011")

df = pd.concat([df1, df2], ignore_index=True)

print("Shape sau merge:", df.shape)

# =========================
# XEM THÔNG TIN DATASET
# =========================
print("\n=== DATASET INFO ===")
df.info()

# =========================
# 2. CHUẨN HÓA TÊN CỘT
# =========================
df.columns = df.columns.str.strip()

# =========================
# 3. FIX CUSTOMER
# =========================
if "Customer ID" in df.columns and "CustomerID" in df.columns:
    df["CustomerID"] = df["CustomerID"].fillna(df["Customer ID"])
    df = df.drop(columns=["Customer ID"])

# =========================
# 4. MISSING
# =========================
missing_count = df.isnull().sum()
missing_percent = (df.isnull().sum() / len(df)) * 100

missing_df = pd.DataFrame({
    "Missing Count": missing_count,
    "Missing (%)": missing_percent
}).sort_values(by="Missing Count", ascending=False)

print("\n=== MISSING DATA ===")
print(missing_df)

# =========================
# 5. SAVE FILE (QUAN TRỌNG)
# =========================
df.to_csv("raw_input_merge.csv", index=False)

print("\nĐã lưu file: raw_input_merge.csv")