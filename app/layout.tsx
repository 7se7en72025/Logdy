import './globals.css'

export const metadata = {
  title: 'Logdy',
  description: 'Open-source structured log viewer — demo'
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
      </body>
    </html>
  )
}
