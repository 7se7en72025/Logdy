import './globals.css'

export const metadata = {
  title: 'Logdy | 観測',
  description: 'Japanese-inspired observability dashboard for real-time logs and AI queries'
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja">
      <body>
        {children}
      </body>
    </html>
  )
}
