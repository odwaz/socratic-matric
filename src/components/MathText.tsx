'use client'

import { useMemo } from 'react'
import katex from 'katex'

interface MathTextProps {
  text: string
  className?: string
}

interface TextSegment {
  type: 'text' | 'inline' | 'block'
  value: string
}

function splitMathSegments(input: string): TextSegment[] {
  const segments: TextSegment[] = []
  // Match $$...$$ (display) or $...$ (inline, not preceded by digit/currency like $0.003)
  const regex = /(\$\$[\s\S]+?\$\$|\$(?!\d+(?:\.\d+)?\b)(?:\\.|[^$\n\\])+?\$)/g
  let lastIndex = 0
  let match: RegExpExecArray | null

  while ((match = regex.exec(input)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ type: 'text', value: input.slice(lastIndex, match.index) })
    }
    const token = match[0]
    if (token.startsWith('$$') && token.endsWith('$$')) {
      segments.push({ type: 'block', value: token.slice(2, -2).trim() })
    } else {
      segments.push({ type: 'inline', value: token.slice(1, -1).trim() })
    }
    lastIndex = regex.lastIndex
  }

  if (lastIndex < input.length) {
    segments.push({ type: 'text', value: input.slice(lastIndex) })
  }

  return segments
}

export function MathText({ text, className }: MathTextProps) {
  const rendered = useMemo(() => {
    const segments = splitMathSegments(text)
    return segments.map((seg, idx) => {
      if (seg.type === 'text') {
        return <span key={idx}>{seg.value}</span>
      }
      try {
        const html = katex.renderToString(seg.value, {
          displayMode: seg.type === 'block',
          throwOnError: false,
          strict: false,
        })
        if (seg.type === 'block') {
          return (
            <span
              key={idx}
              className="my-2 block overflow-x-auto text-center"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          )
        }
        return <span key={idx} dangerouslySetInnerHTML={{ __html: html }} />
      } catch {
        return <span key={idx}>{seg.value}</span>
      }
    })
  }, [text])

  return <span className={className}>{rendered}</span>
}
