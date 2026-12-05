import { ImageResponse } from "next/og";

export const size = { width: 64, height: 64 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#08090D",
          border: "3px solid #D4AF37",
          borderRadius: 14,
          color: "#D4AF37",
          fontSize: 28,
          fontWeight: 800,
          letterSpacing: "-0.04em",
        }}
      >
        VK
      </div>
    ),
    { ...size },
  );
}
