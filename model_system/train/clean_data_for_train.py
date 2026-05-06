import sys
import os
from typing import Optional

import numpy as np
import pandas as pd


# =========================
# FIX: dùng path cố định
# =========================
def find_excel_file(path: Optional[str] = None) -> str:
    if path:
        return path

    # default path
    base_dir = os.path.dirname(os.path.abspath(__file__))
    default_path = os.path.join(base_dir, '..', '..', 'data', 'raw_input.xlsx')

    if os.path.exists(default_path):
        return default_path

    raise FileNotFoundError("Excel file not found at ../../data/raw_input.xlsx")


def read_and_merge_excel(path: str) -> pd.DataFrame:
    sheets = pd.read_excel(path, sheet_name=None)
    df = pd.concat(list(sheets.values()), ignore_index=True)
    return df


def detect_column(df: pd.DataFrame, candidates) -> Optional[str]:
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
        raise KeyError("CustomerID column not found")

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
        Recency_days=(invoice_col, lambda x: (snapshot_date - x.max()).days if pd.notnull(x.max()) else np.nan),
        Frequency=freq_agg,
        Monetary=("Revenue", "sum"),
    )

    grouped = grouped.reset_index().rename(columns={cust_col: "CustomerID", "Recency_days": "Recency"})
    grouped = grouped[["CustomerID", "Recency", "Frequency", "Monetary"]]

    # IQR remove outliers
    def iqr_bounds(s):
        q1 = s.quantile(0.25)
        q3 = s.quantile(0.75)
        iqr = q3 - q1
        return q1 - 1.5 * iqr, q3 + 1.5 * iqr

    lr, ur = iqr_bounds(grouped["Recency"])
    lf, uf = iqr_bounds(grouped["Frequency"])
    lm, um = iqr_bounds(grouped["Monetary"])

    cleaned = grouped[
        grouped["Recency"].between(lr, ur) &
        grouped["Frequency"].between(lf, uf) &
        grouped["Monetary"].between(lm, um)
    ].copy()

    return cleaned


def main(argv):
    base_dir = os.path.dirname(os.path.abspath(__file__))
    artifacts_dir = os.path.join(base_dir, '..', 'artifacts')
    data_dir = os.path.join(base_dir, '..', '..', 'data')

    os.makedirs(artifacts_dir, exist_ok=True)
    os.makedirs(data_dir, exist_ok=True)

    status_path = os.path.join(artifacts_dir, 'status_clean_data_for_train.txt')
    try:
        print("[START] Train Data Cleaning")

        # input path
        input_path = argv[1] if len(argv) > 1 else None
        print("[STEP] Loading input file")
        path = find_excel_file(input_path)
        print(f"[STEP] Merging sheets from: {path}")
        df = read_and_merge_excel(path)

        print(f"[INFO] Rows before: {len(df)}")
        print("[STEP] Dropping missing CustomerID")
        # create_rfm will drop missing and negative qty
        print("[STEP] Removing negative Quantity")
        print("[STEP] Creating RFM")
        cleaned = create_rfm(df)

        print(f"[STEP] Removing outliers (IQR)")
        print(f"[INFO] Rows after: {len(cleaned)}")

        output_path = os.path.join(data_dir, 'clean_data_for_train.csv')
        cleaned.to_csv(output_path, index=False)

        print(f"[DONE] Saved clean_data_for_train.csv -> {output_path}")

        with open(status_path, 'w') as f:
            f.write('SUCCESS')
        print('STATUS:SUCCESS')

    except Exception as e:
        print('[ERROR]', str(e))
        with open(status_path, 'w') as f:
            f.write('FAILED')
        print('STATUS:FAILED')


if __name__ == "__main__":
    main(sys.argv)