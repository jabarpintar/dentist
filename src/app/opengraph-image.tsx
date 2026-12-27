import { ImageResponse } from "next/og";

export const alt = "Rehani Dental Boutique — Elegance, Care, and Sincerity";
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
          padding: "64px 72px",
          background: "linear-gradient(135deg, #1C1B19 0%, #27241F 60%, #1C1B19 100%)",
          color: "#FAF7F2",
          fontFamily: "Georgia, serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
            <div
              style={{
                width: "56px",
                height: "56px",
                borderRadius: "16px",
                border: "1.5px solid rgba(223, 193, 128, 0.45)",
                background: "rgba(255, 255, 255, 0.06)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <svg width="32" height="32" viewBox="0 0 64 64" fill="none">
                <g
                  transform="translate(32 32)"
                  stroke="#DFC180"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M0 -4 C-3 -10 -9 -14 -7 -19 C-5 -23 0 -20 0 -16 C0 -20 5 -23 7 -19 C9 -14 3 -10 0 -4 Z" />
                  <path
                    d="M0 -4 C-3 -10 -9 -14 -7 -19 C-5 -23 0 -20 0 -16 C0 -20 5 -23 7 -19 C9 -14 3 -10 0 -4 Z"
                    transform="rotate(72)"
                  />
                  <path
                    d="M0 -4 C-3 -10 -9 -14 -7 -19 C-5 -23 0 -20 0 -16 C0 -20 5 -23 7 -19 C9 -14 3 -10 0 -4 Z"
                    transform="rotate(144)"
                  />
                  <path
                    d="M0 -4 C-3 -10 -9 -14 -7 -19 C-5 -23 0 -20 0 -16 C0 -20 5 -23 7 -19 C9 -14 3 -10 0 -4 Z"
                    transform="rotate(216)"
                  />
                  <path
                    d="M0 -4 C-3 -10 -9 -14 -7 -19 C-5 -23 0 -20 0 -16 C0 -20 5 -23 7 -19 C9 -14 3 -10 0 -4 Z"
                    transform="rotate(288)"
                  />
                  <circle cx="0" cy="0" r="2.4" fill="#DFC180" stroke="none" />
                </g>
              </svg>
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span
                style={{
                  fontSize: "24px",
                  fontWeight: 600,
                  letterSpacing: "0.22em",
                  color: "#FAF7F2",
                }}
              >
                REHANI
              </span>
              <span
                style={{
                  fontSize: "18px",
                  fontStyle: "italic",
                  color: "#DFC180",
                  marginTop: "2px",
                }}
              >
                Dental Boutique
              </span>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              borderRadius: "9999px",
              border: "1px solid rgba(223, 193, 128, 0.45)",
              background: "rgba(223, 193, 128, 0.12)",
              padding: "10px 22px",
              fontSize: "18px",
              fontFamily: "sans-serif",
              color: "#F3DFB0",
            }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="#DFC180">
              <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
            </svg>
            <span>4,9 / 5</span>
            <span style={{ opacity: 0.6 }}>·</span>
            <span>636 Ulasan Google Maps</span>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px", maxWidth: "960px" }}>
          <div
            style={{
              fontSize: "58px",
              lineHeight: 1.12,
              fontWeight: 500,
              color: "#FAF7F2",
            }}
          >
            Perawatan gigi yang hangat, tenang, dan tanpa rasa cemas.
          </div>
          <div
            style={{
              fontSize: "24px",
              lineHeight: 1.45,
              fontFamily: "sans-serif",
              color: "#CFC8BC",
            }}
          >
            Elegance, Care, and Sincerity · Jl. Bhayangkara No. 24A, Kota Sukabumi
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid rgba(231, 223, 211, 0.2)",
            paddingTop: "24px",
            fontSize: "18px",
            fontFamily: "sans-serif",
            color: "#DFC180",
          }}
        >
          <span>Booking Real-Time 24/7 · Tanpa Antre Manual</span>
          <span style={{ color: "#FAF7F2" }}>Bayar di Klinik · Tanpa Biaya di Muka</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
