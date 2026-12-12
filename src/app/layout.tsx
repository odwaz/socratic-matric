import type { Metadata } from 'next'
import { JetBrains_Mono, Newsreader, Plus_Jakarta_Sans } from 'next/font/google'
import 'katex/dist/katex.min.css'
import './globals.css'

const newsreader = Newsreader({
  subsets: ['latin'],
  variable: '--font-serif',
  weight: ['400', '500', '600'],
  style: ['normal', 'italic'],
  display: 'swap',
})

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-sans',
  weight: ['400', '500', '600', '700'],
  display: 'swap',
})

const jetbrains = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  weight: ['400', '500', '600'],
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'SocraticMatric — Grade 12 CAPS Socratic Mastery Platform',
  description:
    'EFAL-fair Grade 12 CAPS Mathematics & Physical Sciences mastery coach powered by AWS Amplify Gen 3 and a rotating 3-model Amazon Bedrock consensus panel.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${newsreader.variable} ${jakarta.variable} ${jetbrains.variable}`}>
      <body className="min-h-screen bg-[#F6F3EC] font-sans text-[#141D1A] antialiased selection:bg-[#154D38]/15 selection:text-[#11241E]">
        {children}
      </body>
    </html>
  )
}
