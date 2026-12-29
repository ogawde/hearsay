import { ImageResponse } from "next/og";

export const alt = "Hearsay: Everyone was there. Nobody agrees.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const BULBS = ["#ff5a5f", "#f2c45a", "#6fd39a", "#7cc4ff"];

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "#0f2e26", color: "#fbf7ef" }}>
        <div style={{ display: "flex", justifyContent: "space-around", paddingTop: 28 }}>
          {Array.from({ length: 20 }, (_, i) => (
            <div key={i} style={{ width: 22, height: 28, borderRadius: 14, background: BULBS[i % 4] }} />
          ))}
        </div>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", flex: 1, padding: "0 90px" }}>
          <div style={{ fontSize: 40, color: "#f2c45a" }}>Hearsay</div>
          <div style={{ fontSize: 92, lineHeight: 1.1, marginTop: 20 }}>Everyone was there. Nobody agrees.</div>
          <div style={{ fontSize: 34, color: "#b9d0c5", marginTop: 30 }}>Settle the family stories this Christmas.</div>
        </div>
      </div>
    ),
    size,
  );
}
