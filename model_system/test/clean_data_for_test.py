import glob
import sys
import os
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from sklearn.preprocessing import StandardScaler
import seaborn as sns
def find_excel_file() -> str:
    patterns = ["*.xlsx", "*.xls", "*.xlsm"]
    for pat in patterns:
        files = glob.glob(pat)
        if files:
            return files[0]
    raise FileNotFoundError("No Excel file found in current directory. Provide a path as argument.")


def read_and_merge_excel(path: str) -> pd.DataFrame:
    # =========================
    # STEP 1: MERGE FILE / LOAD DATA
    # =========================
    sheets = pd.read_excel(path, sheet_name=None)
    df = pd.concat(list(sheets.values()), ignore_index=True)
    return df


def detect_column(df: pd.DataFrame, candidates):
    # =========================
    # STEP 2: DETECT COLUMNS
    # =========================
    cols = {c.lower(): c for c in df.columns}
    for cand in candidates:
        if cand.lower() in cols:
            return cols[cand.lower()]
    simplified = {c.replace(" ", "").lower(): c for c in df.columns}
    for cand in candidates:
        key = cand.replace(" ", "").lower()
        if key in simplified:
            return simplified[key]
    return None


def create_rfm(df: pd.DataFrame) -> pd.DataFrame:
    cust_col = detect_column(df, ["CustomerID", "Customer ID", "customer_id"])
    invoice_col = detect_column(df, ["InvoiceDate", "Invoice Date", "date", "Date"])
    qty_col = detect_column(df, ["Quantity", "Qty", "quantity"])
    price_col = detect_column(df, ["UnitPrice", "Unit Price", "Price", "price"])
    invoice_no_col = detect_column(df, ["InvoiceNo", "Invoice No", "Invoice"])

    if cust_col is None:
        raise KeyError("CustomerID column not found in Excel sheets")

    if qty_col is None:
        df["Quantity"] = 0
        qty_col = "Quantity"
    if price_col is None:
        df["UnitPrice"] = 0.0
        price_col = "UnitPrice"

    if invoice_col is not None:
        df[invoice_col] = pd.to_datetime(df[invoice_col], errors="coerce")
    else:
        df["InvoiceDate"] = pd.Timestamp.today()
        invoice_col = "InvoiceDate"

    df = df.dropna(subset=[cust_col])
    df[qty_col] = pd.to_numeric(df[qty_col], errors="coerce").fillna(0)
    df = df[df[qty_col] >= 0]
    df[price_col] = pd.to_numeric(df[price_col], errors="coerce").fillna(0.0)
    df["Revenue"] = df[qty_col] * df[price_col]

    snapshot_date = df[invoice_col].max() + pd.Timedelta(days=1)

    if invoice_no_col in df.columns:
        freq_agg = (invoice_no_col, lambda x: x.nunique())
    else:
        freq_agg = (qty_col, lambda x: x.count())

    grouped = df.groupby(cust_col).agg(
        Recency=(invoice_col, lambda x: (snapshot_date - x.max()).days if pd.notnull(x.max()) else np.nan),
        Frequency=freq_agg,
        Monetary=("Revenue", "sum"),
    )

    # Export grouped (customer-level aggregated) raw results for inspection before final feature formatting
    os.makedirs(os.path.join(os.path.dirname(__file__), '..', '..', 'data'), exist_ok=True)
    grouped_out = os.path.join(os.path.dirname(__file__), '..', '..', 'data', 'grouped_by_customer.csv')
    grouped.to_csv(grouped_out)

    grouped = grouped.reset_index().rename(columns={cust_col: "CustomerID"})
    grouped = grouped[["CustomerID", "Recency", "Frequency", "Monetary"]]

    # Export grouped RFM features for inspection (one row per customer)
    os.makedirs(os.path.join(os.path.dirname(__file__), '..', '..', 'data'), exist_ok=True)
    features_out = os.path.join(os.path.dirname(__file__), '..', '..', 'data', 'rfm_features_for_check.csv')
    grouped.to_csv(features_out, index=False)

    # =========================
    # VISUALIZATION PART (FROM RFM PIPELINE)
    # =========================

    os.makedirs("../../data/visuals", exist_ok=True)

    # 1. Distribution RFM
    plt.figure()
    sns.histplot(grouped["Recency"], bins=30)
    plt.title("Recency Distribution")
    plt.savefig("../../data/visuals/recency.png")
    plt.close()

    plt.figure()
    sns.histplot(grouped["Frequency"], bins=30)
    plt.title("Frequency Distribution")
    plt.savefig("../../data/visuals/frequency.png")
    plt.close()

    plt.figure()
    sns.histplot(grouped["Monetary"], bins=30)
    plt.title("Monetary Distribution")
    plt.savefig("../../data/visuals/monetary.png")
    plt.close()

    # 2. RFM scatter visualization
    plt.figure()
    plt.scatter(grouped["Recency"], grouped["Monetary"], alpha=0.5)
    plt.xlabel("Recency")
    plt.ylabel("Monetary")
    plt.title("Recency vs Monetary")
    plt.savefig("../../data/visuals/rm_scatter.png")
    plt.close()

    return grouped


# Outlier handling removed per requirements: soft clipping and JSON params no longer used


def main(argv):
    # =========================
    # MAIN PIPELINE EXECUTION
    # =========================

    artifacts_dir = os.path.join(os.path.dirname(__file__), '..', 'artifacts')  # Tạo đường dẫn thư mục lưu file trung gian (model artifacts)
    os.makedirs(artifacts_dir, exist_ok=True)  # Tạo thư mục artifacts nếu chưa tồn tại
    status_path = os.path.join(artifacts_dir, 'status_clean_data_for_test.txt')  # File trạng thái để backend kiểm tra pipeline chạy thành công hay không

    try:
        print('[START] Test Data Cleaning')  # Thông báo bắt đầu pipeline xử lý dữ liệu

        path = argv[1] if len(argv) > 1 else find_excel_file()  # Lấy file input từ tham số hoặc tự tìm file excel trong thư mục
        print(f"[STEP] Loading input file: {path}")  # In ra đường dẫn file đang xử lý

        raw = read_and_merge_excel(path)  # Đọc và merge tất cả sheet trong file Excel 
        print(f"[INFO] Rows before: {len(raw)}")  # In số dòng dữ liệu ban đầu

        print('[STEP] Creating RFM')  # Thông báo đang tạo đặc trưng RFM
        rfm = create_rfm(raw)  # Tạo bộ feature RFM từ dữ liệu raw
        # =========================
        # STEP: SCALING DATA (IMPORTANT FOR KMEANS)
        # =========================
        print('[STEP] Scaling RFM using StandardScaler')

        scaler = StandardScaler()

        rfm_scaled = rfm.copy()
        rfm_scaled[["Recency", "Frequency", "Monetary"]] = scaler.fit_transform(
            rfm_scaled[["Recency", "Frequency", "Monetary"]]
        )

        rfm_handled = rfm_scaled
        out_path = os.path.join(os.path.dirname(__file__), '..', '..', 'data', 'clean_data_for_test.csv')  # Đường dẫn file output cuối cùng
        rfm_handled.to_csv(out_path, index=False)  # Lưu dữ liệu đã xử lý ra CSV
        print(f"[INFO] Rows after: {len(rfm_handled)}")  # In số dòng sau xử lý
        print(f"[DONE] Saved clean_data_for_test.csv -> {out_path}")  # Xác nhận lưu file thành công

        with open(status_path, 'w') as sf:  # Mở file trạng thái
            sf.write('SUCCESS')  # Ghi trạng thái thành công cho backend đọc
        print('STATUS:SUCCESS')  # In trạng thái SUCCESS ra console

    except Exception as e:
        print('[ERROR]', str(e))  # In lỗi nếu pipeline thất bại
        with open(status_path, 'w') as sf:  # Mở file trạng thái khi lỗi
            sf.write('FAILED')  # Ghi FAILED để backend nhận biết lỗi
        print('STATUS:FAILED')  # In trạng thái FAILED ra console


if __name__ == "__main__":
    main(sys.argv)  # Chạy pipeline với tham số truyền từ command line