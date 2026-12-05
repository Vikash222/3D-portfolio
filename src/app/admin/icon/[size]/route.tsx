import { ImageResponse } from "next/og";
import { connection } from "next/server";

export async function GET(
  _req: Request,
  context: { params: Promise<{ size: string }> },
) {
  await connection();
  const { size } = await context.params;
  const px = size === "512" ? 512 : 192;
  const fontSize = Math.round(px * 0.36);
  const border = Math.max(4, Math.round(px * 0.035));
  const radius = Math.round(px * 0.22);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "#08090D",
          border: `${border}px solid #D4AF37`,
          borderRadius: radius,
          color: "#D4AF37",
          fontFamily: "sans-serif",
          fontWeight: 800,
          letterSpacing: "-0.04em",
        }}
      >
        <div style={{ fontSize, lineHeight: 1 }}>VK</div>
        <div
          style={{
            marginTop: Math.round(px * 0.04),
            fontSize: Math.round(px * 0.11),
            color: "#F5F2EA",
            letterSpacing: "0.2em",
          }}
        >
          CMS
        </div>
      </div>
    ),
    { width: px, height: px },
  );
}
