import React from "react";

export default function HeaderBar() {
  return (
    <header
      style={{
        padding: "14px 24px",
        borderBottom: "1px solid #e6e6e6",
        background: "#ffffff",
        boxShadow: "0 2px 6px rgba(0,0,0,0.05)",
      }}
    >
      <div
        style={{
          maxWidth: 1200,
          margin: "0 auto",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <div>
          <div style={{ fontSize: 18, fontWeight: 700 }}>
            Customer Segmentation Dashboard
          </div>
          <div style={{ fontSize: 12, color: "#888" }}>
            RFM Analysis • K-Means
          </div>
        </div>

        <div
          style={{
            fontSize: 13,
            padding: "6px 12px",
            borderRadius: 20,
            background: "#f0f7ff",
            color: "#1677ff",
            fontWeight: 500,
          }}
        >
          ● Ready
        </div>
      </div>
    </header>
  );
}
