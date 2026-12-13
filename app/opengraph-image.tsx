import { ImageResponse } from "next/og";
import { APP_NAME, APP_TAGLINE } from "@/config/constants";

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 84px",
          backgroundColor: "#FFF7F4",
          color: "#263D3B",
          fontFamily: "Georgia, serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          <div
            style={{
              width: "40px",
              height: "40px",
              borderRadius: "10px",
              backgroundColor: "#3D5B59",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <div
              style={{
                width: "14px",
                height: "14px",
                borderRadius: "9999px",
                backgroundColor: "#FCB5AC",
              }}
            />
          </div>
          <span
            style={{
              fontSize: "24px",
              fontFamily: "sans-serif",
              fontWeight: 600,
              color: "#263D3B",
            }}
          >
            {APP_NAME}
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div style={{ fontSize: "74px", lineHeight: 1.06 }}>
            Make Your AI GF
          </div>
          <div
            style={{
              fontSize: "74px",
              lineHeight: 1.06,
              color: "#3D5B59",
              borderBottom: "4px solid #FCB5AC",
              alignSelf: "flex-start",
              paddingBottom: "8px",
            }}
          >
            and Have Fun.
          </div>
        </div>

        <div
          style={{
            fontSize: "24px",
            fontFamily: "sans-serif",
            color: "#435E5B",
          }}
        >
          {APP_TAGLINE}
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
