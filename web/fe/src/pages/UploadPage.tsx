import React, { useState } from "react";
import {
  Upload,
  AlertCircle,
  CheckCircle,
  Users,
  TrendingUp,
  Heart,
  AlertTriangle,
  Filter,
} from "lucide-react";
import { postFile } from "../services/api";

interface TableRow {
  customer_id: string;
  recency_days: number;
  frequency: number;
  monetary: number;
  cluster: string;
  cluster_label: string;
  segment_name: string;
}

export default function UploadPage() {
  const [mode, setMode] = useState<"retrain" | "test">("test");
  const [file, setFile] = useState<File | null>(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [table, setTable] = useState<TableRow[]>([]);
  const [filterSegment, setFilterSegment] = useState<string | null>(null);

  // =========================
  // SUBMIT
  // =========================
  const handleSubmit = async () => {
    if (!file) {
      setMessage("Vui lòng chọn file");
      return;
    }

    try {
      setLoading(true);
      setMessage("Đang xử lý...");

      const url =
        mode === "retrain"
          ? "http://localhost:4000/retrain"
          : "http://localhost:4000/test";

      const res: any = await postFile(url, file);

      if (res && Array.isArray(res.data)) {
        setTable(res.data);
        setMessage("");
      } else if (res.result) {
        const fileUrl = "http://localhost:4000" + res.result;
        const csvResp = await fetch(fileUrl);
        const text = await csvResp.text();

        const rows = text
          .trim()
          .split("\n")
          .map((r) => r.split(","));

        const headers = rows.shift() || [];

        const data = rows.map((r) => {
          const obj = Object.fromEntries(r.map((c, i) => [headers[i], c]));

          return {
            customer_id: obj.CustomerID,
            recency_days: Number(obj.Recency),
            frequency: Number(obj.Frequency),
            monetary: Number(obj.Monetary),
            cluster: obj.cluster,
            cluster_label: obj.cluster_label,
            segment_name:
              obj.cluster_label === "I"
                ? "Low / Occasional"
                : obj.cluster_label === "II"
                  ? "VIP"
                  : obj.cluster_label === "III"
                    ? "Churn / Lost"
                    : "Loyal",
          };
        });

        setTable(data);
        setMessage("");
      }
    } catch (e: any) {
      setMessage("Lỗi: " + e.message);
    } finally {
      setLoading(false);
    }
  };

  // =========================
  // STATS
  // =========================
  const total = table.length;
  const vip = table.filter((r) => r.segment_name === "VIP").length;
  const loyal = table.filter((r) => r.segment_name === "Loyal").length;
  const churn = table.filter((r) => r.segment_name === "Churn / Lost").length;
  const occasional = table.filter(
    (r) => r.segment_name === "Low / Occasional",
  ).length;

  const filteredTable = filterSegment
    ? table.filter((r) => r.segment_name === filterSegment)
    : table;

  // =========================
  // COLORS
  // =========================
  const getColor = (seg: string) => {
    switch (seg) {
      case "VIP":
        return "#f59e0b";
      case "Loyal":
        return "#3b82f6";
      case "Churn / Lost":
        return "#ef4444";
      default:
        return "#64748b";
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        padding: 24,
        background:
          "linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #0f172a 100%)",
        fontFamily: "sans-serif",
      }}
    >
      {/* HEADER */}
      <h1 style={{ color: "#fff", marginBottom: 20 }}>
        Customer Segmentation Dashboard
      </h1>

      {/* UPLOAD */}
      <div
        style={{
          background: "rgba(255,255,255,0.05)",
          padding: 20,
          borderRadius: 10,
          marginBottom: 20,
        }}
      >
        <select value={mode} onChange={(e) => setMode(e.target.value as any)}>
          <option value="test">Test</option>
          <option value="retrain">Retrain</option>
        </select>

        <input
          type="file"
          style={{ marginLeft: 10 }}
          onChange={(e) => setFile(e.target.files ? e.target.files[0] : null)}
        />

        <button
          onClick={handleSubmit}
          style={{
            marginLeft: 10,
            padding: "6px 12px",
            background: "#06b6d4",
            color: "#fff",
            border: "none",
            borderRadius: 6,
            cursor: "pointer",
          }}
        >
          {loading ? "Loading..." : "Submit"}
        </button>

        <div style={{ color: "#ddd", marginTop: 10 }}>{message}</div>
      </div>

      {/* SUMMARY */}
      {table.length > 0 && (
        <>
          <div style={{ display: "flex", gap: 10, marginBottom: 20 }}>
            {[
              ["Total", total],
              ["VIP", vip],
              ["Loyal", loyal],
              ["Churn", churn],
              ["Occasional", occasional],
            ].map(([label, value]) => (
              <div
                key={label}
                style={{
                  flex: 1,
                  padding: 16,
                  background: "rgba(255,255,255,0.08)",
                  borderRadius: 10,
                  textAlign: "center",
                  color: "#fff",
                }}
              >
                <div style={{ fontSize: 12 }}>{label}</div>
                <div style={{ fontSize: 22, fontWeight: "bold" }}>{value}</div>
              </div>
            ))}
          </div>

          {/* FILTER */}
          <div style={{ marginBottom: 10 }}>
            <button onClick={() => setFilterSegment(null)}>All</button>
            {["VIP", "Loyal", "Churn / Lost", "Low / Occasional"].map((seg) => (
              <button
                key={seg}
                style={{ marginLeft: 8 }}
                onClick={() => setFilterSegment(seg)}
              >
                {seg}
              </button>
            ))}
          </div>

          {/* TABLE */}
          <table
            style={{
              width: "100%",
              background: "#fff",
              borderRadius: 10,
              overflow: "hidden",
              borderCollapse: "collapse",
            }}
          >
            <thead style={{ background: "#f1f5f9" }}>
              <tr>
                <th style={{ padding: 10 }}>CustomerID</th>
                <th>Recency (days)</th>
                <th>Frequency</th>
                <th>Monetary ($)</th>
                <th>Cluster</th>
                <th>Segment</th>
              </tr>
            </thead>

            <tbody>
              {filteredTable.map((row, i) => (
                <tr
                  key={i}
                  style={{
                    textAlign: "center",
                    borderTop: "1px solid #eee",
                  }}
                >
                  <td>{row.customer_id}</td>
                  <td>{row.recency_days}</td>
                  <td>{row.frequency}</td>
                  <td>${row.monetary.toFixed(2)}</td>
                  <td>{row.cluster_label}</td>
                  <td>
                    <span
                      style={{
                        background: getColor(row.segment_name),
                        color: "#fff",
                        padding: "4px 10px",
                        borderRadius: 10,
                        fontSize: 12,
                      }}
                    >
                      {row.segment_name}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
}
