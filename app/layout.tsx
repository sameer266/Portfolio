
import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  metadataBase: new URL('https://www.sameerbaiju.com.np'),
  title: 'Sameer Baiju | Portfolio',
  description: 'Portfolio website for Sameer Baiju, full-stack developer and machine learning enthusiast.',
  generator: 'Next.js',
  authors: [{ name: 'Sameer Baiju' }],
  keywords: ['Sameer Baiju', 'Portfolio', 'Full-stack Developer', 'React', 'Django', 'Machine Learning', 'Web Development'],

  // Google Search Console verification
  verification: {
    google: 'KmEqmYbObMO0fSZE4tTyzmFPArY1R7TdVBA2nADz9rE',
  },

  openGraph: {
    title: 'Sameer Baiju | Portfolio',
    description: 'Portfolio website for Sameer Baiju, full-stack developer and machine learning enthusiast.',
    url: 'https://www.sameerbaiju.com.np',
    siteName: 'Sameer Baiju Portfolio',
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Sameer Baiju | Portfolio',
    description: 'Portfolio website for Sameer Baiju, full-stack developer and machine learning enthusiast.',
    creator: '@sameerbaiju',
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="icon" type="image/png" href="/favicon1.png" />
      </head>
      <body>{children}</body>
    </html>
  )
}
