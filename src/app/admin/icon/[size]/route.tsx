import { ImageResponse } from "next/og";
import { connection } from "next/server";
import { resolveAdminLogoDataUrl } from "@/lib/admin-logo";

export async function GET(
  _req: Request,
  context: { params: Promise<{ size: string }> },
) {
  await connection();
  const { size } = await context.params;
  const px = size === "512" ? 512 : 192;
  const { dataUrl } = await resolveAdminLogoDataUrl();
  const radius = Math.round(px * 0.22);
  const border = Math.max(4, Math.round(px * 0.03));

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
          border: `${border}px solid #D4AF37`,
          borderRadius: radius,
          overflow: "hidden",
        }}
      >
        {dataUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={dataUrl}
            alt="Logo"
            width={px}
            height={px}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              objectPosition: "top",
            }}
          />
        ) : (
          <div
            style={{
              color: "#D4AF37",
              fontSize: Math.round(px * 0.42),
              fontWeight: 800,
              fontFamily: "sans-serif",
            }}
          >
            V
          </div>
        )}
      </div>
    ),
    { width: px, height: px },
  );
}
