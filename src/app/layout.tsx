import type { Metadata } from 'next'
import 'katex/dist/katex.min.css'
import './globals.css'

export const metadata: Metadata = {
  title: 'SocraticMatric — EFAL-Fair CAPS Grade 12 Socratic Mastery Coach',
  description:
    'Free, Socratic dialog-driven Grade 12 CAPS Mathematics & Physical Sciences mastery platform powered by AWS Amplify Gen 3 and a rotating 3-model Amazon Bedrock panel.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#f8faf9] text-slate-900 antialiased">{children}</body>
    </html>
  )
}
