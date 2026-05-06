import React, { useState } from "react";
import {
  Upload,
  AlertCircle,
  CheckCircle,
  Users,
  TrendingUp,
  Heart,
  AlertTriangle,
  Download,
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
  const [hovered, setHovered] = useState<number | null>(null);
  const [filterSegment, setFilterSegment] = useState<string | null>(null);

  const handleSubmit = async () => {
    if (!file) {
      setMessage("Vui lòng chọn file");
      return;
    }

    try {
      setLoading(true);
      setMessage("Đang tải file...");

      const url =
        mode === "retrain"
          ? "http://localhost:4000/retrain"
          : "http://localhost:4000/test";

      const res: any = await postFile(url, file);

      console.log("API RESPONSE:", res);

      // JSON response (new API)
      if (res && Array.isArray(res.data)) {
        setTable(res.data);
        setMessage("");
        setLoading(false);
        return;
      }

      // CSV fallback
      if (res.result) {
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
        setLoading(false);
      }
    } catch (e: any) {
      setMessage("Lỗi: " + e.message);
      setLoading(false);
    }
  };

  // Statistics
  const total = table.length;
  const vip = table.filter((r) => r.segment_name === "VIP").length;
  const loyal = table.filter((r) => r.segment_name === "Loyal").length;
  const churn = table.filter((r) => r.segment_name === "Churn / Lost").length;
  const occasional = table.filter((r) => r.segment_name === "Low / Occasional")
    .length;

  // Filtered data
  const filteredTable = filterSegment
    ? table.filter((r) => r.segment_name === filterSegment)
    : table;

  const getSegmentColor = (segment: string) => {
    switch (segment) {
      case "VIP":
        return { bg: "bg-amber-50", text: "text-amber-900", badge: "bg-amber-500" };
      case "Loyal":
        return { bg: "bg-blue-50", text: "text-blue-900", badge: "bg-blue-500" };
      case "Churn / Lost":
        return { bg: "bg-red-50", text: "text-red-900", badge: "bg-red-500" };
      case "Low / Occasional":
        return { bg: "bg-slate-50", text: "text-slate-900", badge: "bg-slate-500" };
      default:
        return { bg: "bg-gray-50", text: "text-gray-900", badge: "bg-gray-500" };
    }
  };

  const getSegmentIcon = (segment: string) => {
    switch (segment) {
      case "VIP":
        return <Heart className="w-4 h-4" />;
      case "Loyal":
        return <TrendingUp className="w-4 h-4" />;
      case "Churn / Lost":
        return <AlertTriangle className="w-4 h-4" />;
      case "Low / Occasional":
        return <Users className="w-4 h-4" />;
      default:
        return <Users className="w-4 h-4" />;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6 md:p-8">
      {/* Header */}
      <div className="max-w-7xl mx-auto mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-12 h-12 bg-gradient-to-br from-cyan-400 to-blue-500 rounded-lg flex items-center justify-center">
            <Users className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-white tracking-tight">
              Customer Segmentation
            </h1>
            <p className="text-slate-400 text-sm mt-1">
              Phân tích và phân loại khách hàng dựa trên RFM
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto">
        {/* Upload Section */}
        <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-8 mb-8 shadow-xl">
          <div className="grid md:grid-cols-2 gap-8">
            {/* Mode Selection */}
            <div>
              <label className="block text-sm font-semibold text-white mb-3">
                Chế độ xử lý
              </label>
              <select
                value={mode}
                onChange={(e) => setMode(e.target.value as any)}
                className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-cyan-400 transition"
              >
                <option value="test" className="bg-slate-900">
                  Test mô hình
                </option>
                <option value="retrain" className="bg-slate-900">
                  Huấn luyện lại
                </option>
              </select>
            </div>

            {/* File Upload */}
            <div>
              <label className="block text-sm font-semibold text-white mb-3">
                Chọn file
              </label>
              <label className="flex items-center justify-center w-full px-4 py-3 bg-white/10 border-2 border-dashed border-white/30 rounded-lg cursor-pointer hover:bg-white/20 hover:border-cyan-400 transition group">
                <div className="flex items-center gap-2">
                  <Upload className="w-5 h-5 text-cyan-400 group-hover:scale-110 transition" />
                  <span className="text-white text-sm font-medium">
                    {file ? file.name : "Click để chọn file"}
                  </span>
                </div>
                <input
                  type="file"
                  className="hidden"
                  onChange={(e) => setFile(e.target.files ? e.target.files[0] : null)}
                  accept=".csv,.xlsx,.xls"
                />
              </label>
            </div>
          </div>

          {/* Submit Button & Message */}
          <div className="mt-6 flex flex-col sm:flex-row gap-4">
            <button
              onClick={handleSubmit}
              disabled={!file || loading}
              className="flex-1 px-6 py-3 bg-gradient-to-r from-cyan-400 to-blue-500 text-white font-semibold rounded-lg hover:shadow-lg hover:shadow-cyan-500/50 disabled:opacity-50 disabled:cursor-not-allowed transition transform hover:scale-105 active:scale-95 flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Đang xử lý...
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4" />
                  Gửi file
                </>
              )}
            </button>
          </div>

          {/* Message Alert */}
          {message && (
            <div
              className={`mt-4 p-4 rounded-lg flex items-center gap-3 ${
                message.includes("Lỗi")
                  ? "bg-red-500/20 border border-red-500/50 text-red-200"
                  : message.includes("Đang")
                    ? "bg-blue-500/20 border border-blue-500/50 text-blue-200"
                    : "bg-green-500/20 border border-green-500/50 text-green-200"
              }`}
            >
              {message.includes("Lỗi") ? (
                <AlertCircle className="w-5 h-5 flex-shrink-0" />
              ) : message.includes("Đang") ? (
                <div className="w-5 h-5 border-2 border-blue-400 border-t-transparent rounded-full animate-spin flex-shrink-0" />
              ) : (
                <CheckCircle className="w-5 h-5 flex-shrink-0" />
              )}
              <span className="text-sm">{message}</span>
            </div>
          )}
        </div>

        {/* Results */}
        {table.length > 0 && (
          <>
            {/* Statistics Cards */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
              {[
                {
                  label: "Tổng cộng",
                  value: total,
                  icon: Users,
                  color: "from-blue-400 to-cyan-500",
                },
                {
                  label: "VIP",
                  value: vip,
                  icon: Heart,
                  color: "from-amber-400 to-orange-500",
                },
                {
                  label: "Loyal",
                  value: loyal,
                  icon: TrendingUp,
                  color: "from-green-400 to-emerald-500",
                },
                {
                  label: "Churn",
                  value: churn,
                  icon: AlertTriangle,
                  color: "from-red-400 to-pink-500",
                },
                {
                  label: "Occasional",
                  value: occasional,
                  icon: Users,
                  color: "from-slate-400 to-slate-500",
                },
              ].map((stat) => {
                const Icon = stat.icon;
                return (
                  <div
                    key={stat.label}
                    className="bg-white/10 backdrop-blur-md border border-white/20 rounded-xl p-4 hover:bg-white/20 transition transform hover:scale-105"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-slate-300 text-xs font-medium uppercase tracking-wider">
                        {stat.label}
                      </p>
                      <div
                        className={`w-8 h-8 bg-gradient-to-br ${stat.color} rounded-lg flex items-center justify-center`}
                      >
                        <Icon className="w-4 h-4 text-white" />
                      </div>
                    </div>
                    <p className="text-3xl font-bold text-white">
                      {stat.value}
                    </p>
                    <p className="text-slate-400 text-xs mt-2">
                      {((stat.value / total) * 100).toFixed(1)}%
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Filter & Table Controls */}
            <div className="flex flex-col sm:flex-row gap-4 mb-6">
              <div className="flex-1">
                <label className="block text-sm font-semibold text-white mb-2">
                  Lọc theo phân khúc
                </label>
                <div className="flex gap-2 flex-wrap">
                  <button
                    onClick={() => setFilterSegment(null)}
                    className={`px-4 py-2 rounded-lg font-medium text-sm transition flex items-center gap-2 ${
                      filterSegment === null
                        ? "bg-cyan-500 text-white"
                        : "bg-white/10 text-slate-300 hover:bg-white/20"
                    }`}
                  >
                    <Filter className="w-4 h-4" />
                    Tất cả ({total})
                  </button>
                  {[
                    { name: "VIP", icon: Heart },
                    { name: "Loyal", icon: TrendingUp },
                    { name: "Churn / Lost", icon: AlertTriangle },
                    { name: "Low / Occasional", icon: Users },
                  ].map((seg) => {
                    const Icon = seg.icon;
                    const count = table.filter(
                      (r) => r.segment_name === seg.name
                    ).length;
                    return (
                      <button
                        key={seg.name}
                        onClick={() => setFilterSegment(seg.name)}
                        className={`px-4 py-2 rounded-lg font-medium text-sm transition flex items-center gap-2 ${
                          filterSegment === seg.name
                            ? "bg-cyan-500 text-white"
                            : "bg-white/10 text-slate-300 hover:bg-white/20"
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        {seg.name} ({count})
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Table */}
            <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl overflow-hidden shadow-xl">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-white/5 border-b border-white/10">
                      <th className="px-6 py-4 text-left text-xs font-semibold text-slate-300 uppercase tracking-wider">
                        Customer ID
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-slate-300 uppercase tracking-wider">
                        Recency
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-slate-300 uppercase tracking-wider">
                        Frequency
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-slate-300 uppercase tracking-wider">
                        Monetary
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-slate-300 uppercase tracking-wider">
                        Segment
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {filteredTable.length > 0 ? (
                      filteredTable.map((row, idx) => {
                        const colors = getSegmentColor(row.segment_name);
                        const SegmentIcon = getSegmentIcon(row.segment_name);
                        return (
                          <tr
                            key={idx}
                            onMouseEnter={() => setHovered(idx)}
                            onMouseLeave={() => setHovered(null)}
                            className={`transition ${
                              hovered === idx
                                ? "bg-white/15"
                                : "bg-transparent hover:bg-white/10"
                            }`}
                          >
                            <td className="px-6 py-4">
                              <span className="font-medium text-white">
                                {row.customer_id}
                              </span>
                            </td>
                            <td className="px-6 py-4">
                              <span className="text-slate-300">
                                {row.recency_days} days
                              </span>
                            </td>
                            <td className="px-6 py-4">
                              <span className="text-slate-300">
                                {row.frequency} times
                              </span>
                            </td>
                            <td className="px-6 py-4">
                              <span className="font-semibold text-emerald-400">
                                ${row.monetary?.toFixed(2)}
                              </span>
                            </td>
                            <td className="px-6 py-4">
                              <div
                                className={`inline-flex items-center gap-2 px-4 py-2 rounded-full font-semibold text-sm text-white ${colors.badge} bg-opacity-20 border ${colors.badge} border-opacity-30`}
                              >
                                {SegmentIcon}
                                {row.segment_name}
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan={5} className="px-6 py-12 text-center">
                          <p className="text-slate-400">
                            Không có dữ liệu phù hợp
                          </p>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Table Footer */}
              <div className="bg-white/5 border-t border-white/10 px-6 py-4">
                <p className="text-sm text-slate-400">
                  Hiển thị <span className="font-semibold text-white">{filteredTable.length}</span>{" "}
                  / <span className="font-semibold text-white">{total}</span> bản ghi
                </p>
              </div>
            </div>
          </>
        )}

        {/* Empty State */}
        {table.length === 0 && !loading && (
          <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-12 text-center">
            <div className="w-16 h-16 bg-white/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <Upload className="w-8 h-8 text-slate-400" />
            </div>
            <h3 className="text-lg font-semibold text-white mb-2">
              Chưa có dữ liệu
            </h3>
            <p className="text-slate-400">
              Tải lên file CSV hoặc Excel để bắt đầu phân tích khách hàng
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
