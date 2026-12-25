import { ImageResponse } from 'next/og'

export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: 64,
          background: '#f4f0e7',
          color: '#191713',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', maxWidth: 720 }}>
          <div style={{ display: 'flex', alignItems: 'center', fontSize: 42, fontWeight: 700 }}>
            urua
            <div style={{ width: 11, height: 11, borderRadius: 999, background: '#b8d91f', marginLeft: 8, marginTop: 14 }} />
          </div>
          <div style={{ fontSize: 82, fontWeight: 700, lineHeight: 1, letterSpacing: '-0.05em', marginTop: 78 }}>
            Your shop. One link.
          </div>
          <div style={{ fontSize: 29, lineHeight: 1.35, color: '#534d43', marginTop: 28 }}>
            Add your products once. Share everywhere. Chat with customers on WhatsApp.
          </div>
        </div>
        <div
          style={{
            width: 330,
            height: 430,
            borderRadius: 42,
            background: '#191713',
            display: 'flex',
            flexDirection: 'column',
            padding: 24,
            color: '#fffdf8',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ fontSize: 18, fontWeight: 700 }}>urua.</div>
            <div style={{ fontSize: 13, color: '#d8d4c8' }}>Shop on WhatsApp</div>
          </div>
          <div style={{ display: 'flex', gap: 12, marginTop: 42 }}>
            <div style={{ width: 132, height: 176, borderRadius: 22, background: '#cda895' }} />
            <div style={{ width: 132, height: 176, borderRadius: 22, background: '#c7d9a0' }} />
          </div>
          <div style={{ marginTop: 24, height: 56, borderRadius: 999, background: '#25d366', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 17, fontWeight: 700 }}>
            Chat on WhatsApp
          </div>
        </div>
      </div>
    ),
    { ...size },
  )
}
