import React, { useState } from "react";
import { postFile } from "../services/api";

export default function UploadPage() {
  const [mode, setMode] = useState<"retrain" | "test">("retrain");
  const [file, setFile] = useState<File | null>(null);
  const [message, setMessage] = useState("");
  const [table, setTable] = useState<any[]>([]);

  const handleSubmit = async () => {
    if (!file) return setMessage("Select file");
    try {
      setMessage("Uploading...");
      if (mode === "retrain") {
        const res = await postFile("http://localhost:4000/retrain", file);
        setMessage(res.message || "Retrain done");
      } else {
        const blob = await postFile("http://localhost:4000/test", file);
        // parse CSV blob
        const text = await blob.text();
        const rows = text
          .trim()
          .split("\n")
          .map((r) => r.split(","));
        const headers = rows.shift() || [];
        const data = rows.map((r) =>
          Object.fromEntries(r.map((c, i) => [headers[i], c])),
        );
        setTable(data);
        setMessage("Test complete");
      }
    } catch (e: any) {
      setMessage("Error: " + e.message);
    }
  };

  return (
    <div style={{ padding: 20 }}>
      <h3>Upload</h3>
      <div>
        <select value={mode} onChange={(e) => setMode(e.target.value as any)}>
          <option value="retrain">Retrain</option>
          <option value="test">Test</option>
        </select>
      </div>
      <div style={{ marginTop: 10 }}>
        <input
          type="file"
          onChange={(e) => setFile(e.target.files ? e.target.files[0] : null)}
        />
      </div>
      <div style={{ marginTop: 10 }}>
        <button onClick={handleSubmit}>Submit</button>
      </div>
      <div style={{ marginTop: 10 }}>{message}</div>
      {table.length > 0 && (
        <table border={1} style={{ marginTop: 10 }}>
          <thead>
            <tr>
              {Object.keys(table[0]).map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.map((row, idx) => (
              <tr key={idx}>
                {Object.keys(row).map((k) => (
                  <td key={k}>{row[k]}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
