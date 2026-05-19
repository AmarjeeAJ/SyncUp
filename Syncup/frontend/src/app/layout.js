import './globals.css'

export const metadata = {
  title: 'Syncup Coaching Feed',
  description: 'Realtime coaching feed application',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
