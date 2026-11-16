import React, { useState, useEffect, useRef } from 'react'

interface DecryptedTextProps {
  text: string
  speed?: number
  maxIterations?: number
  sequential?: boolean
  revealDirection?: 'start' | 'end' | 'center'
  useOriginalCharsOnly?: boolean
  characters?: string
  className?: string
  parentClassName?: string
  encryptedClassName?: string
  animateOn?: 'view' | 'hover'
  style?: React.CSSProperties
}

export default function DecryptedText({
  text,
  speed = 40,
  maxIterations = 10,
  sequential = true,
  revealDirection = 'start',
  characters = '0123456789ABCDEF!@#$%&*?_~',
  className = '',
  parentClassName = '',
  encryptedClassName = '',
  animateOn = 'view',
  style = {},
}: DecryptedTextProps) {
  const [displayText, setDisplayText] = useState<string>(text)
  const [isHovering, setIsHovering] = useState<boolean>(false)
  const [isScrambling, setIsScrambling] = useState<boolean>(false)
  const [revealedIndices, setRevealedIndices] = useState<Set<number>>(new Set())
  const hasAnimatedRef = useRef<boolean>(false)
  const containerRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    let interval: any
    let currentIteration = 0

    const getNextChar = (originalChar: string) => {
      if (originalChar === ' ') return ' '
      return characters[Math.floor(Math.random() * characters.length)]
    }

    const startScramble = () => {
      setIsScrambling(true)
      currentIteration = 0
      const nextRevealed = new Set<number>()

      interval = setInterval(() => {
        setDisplayText(() => {
          if (sequential) {
            if (nextRevealed.size < text.length) {
              const nextIndex =
                revealDirection === 'start'
                  ? nextRevealed.size
                  : revealDirection === 'end'
                  ? text.length - 1 - nextRevealed.size
                  : Math.floor(text.length / 2) +
                    (nextRevealed.size % 2 === 0 ? 1 : -1) * Math.ceil(nextRevealed.size / 2)

              nextRevealed.add(nextIndex)
              setRevealedIndices(new Set(nextRevealed))
            } else {
              clearInterval(interval)
              setIsScrambling(false)
              return text
            }
          } else {
            currentIteration++
            if (currentIteration >= maxIterations) {
              clearInterval(interval)
              setIsScrambling(false)
              setRevealedIndices(new Set(Array.from({ length: text.length }, (_, i) => i)))
              return text
            }
          }

          return text
            .split('')
            .map((char, i) => {
              if (char === ' ') return ' '
              if (nextRevealed.has(i)) return text[i]
              return getNextChar(char)
            })
            .join('')
        })
      }, speed)
    }

    if (animateOn === 'view') {
      if (!hasAnimatedRef.current) {
        hasAnimatedRef.current = true
        startScramble()
      }
    } else if (animateOn === 'hover' && isHovering) {
      startScramble()
    }

    return () => {
      if (interval) clearInterval(interval)
    }
  }, [text, speed, maxIterations, sequential, revealDirection, characters, animateOn, isHovering])

  return (
    <span
      ref={containerRef}
      className={`inline-block whitespace-nowrap ${parentClassName}`}
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={() => setIsHovering(false)}
      style={{ display: 'inline-block', ...style }}
    >
      <span className="sr-only" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0,0,0,0)' }}>
        {text}
      </span>
      <span aria-hidden="true">
        {displayText.split('').map((char, index) => {
          const isRevealed = revealedIndices.has(index) || !isScrambling
          return (
            <span
              key={index}
              className={isRevealed ? className : `${encryptedClassName || 'text-emerald-400 opacity-70'}`}
              style={{
                color: isRevealed ? undefined : '#34D399',
                opacity: isRevealed ? 1 : 0.75,
                fontFamily: isRevealed ? 'inherit' : 'ui-monospace, monospace',
                transition: 'color 0.15s ease',
              }}
            >
              {char}
            </span>
          )
        })}
      </span>
    </span>
  )
}
