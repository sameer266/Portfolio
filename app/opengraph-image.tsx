import { ImageResponse } from "next/og"

export const alt = "Sameer Baiju, Software & AI, Cybersecurity"
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "0 96px",
          color: "#ffffff",
          backgroundColor: "#000000",
          backgroundImage: "linear-gradient(135deg, #000000 45%, #3a0508 100%)",
        }}
      >
        <div style={{ display: "flex", fontSize: 124, letterSpacing: -4 }}>Sameer Baiju</div>
        <div style={{ display: "flex", width: 160, height: 4, margin: "36px 0", backgroundColor: "#b91c1c" }} />
        <div style={{ display: "flex", fontSize: 42, color: "#d4d4d4" }}>Software & AI | Cybersecurity</div>
        <div style={{ display: "flex", marginTop: 72, fontSize: 30, color: "#a3a3a3" }}>sameerbaiju.com.np</div>
      </div>
    ),
    size,
  )
}
