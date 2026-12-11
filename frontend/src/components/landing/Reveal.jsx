
import { useEffect, useRef, useState } from 'react'

// Show immediately when animations are not wanted or not supported.
const skipAnimation = () =>
  typeof window === 'undefined' ||
  !('IntersectionObserver' in window) ||
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

export default function Reveal({
  as: Tag = 'div',
  delay = 0,
  className = '',
  children,
  ...rest
}) {
  const ref = useRef(null)
  const [visible, setVisible] = useState(skipAnimation)
  const [settled, setSettled] = useState(skipAnimation)

  useEffect(() => {
    if (visible) return undefined

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true)
          observer.disconnect()
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' },
    )

    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [visible])

  // Remove the stagger delay after the entrance animation finishes.
  const handleEnd = (e) => {
    if (e.target === e.currentTarget && e.propertyName === 'opacity') {
      setSettled(true)
    }
  }

  return (
    <Tag
      ref={ref}
      className={`reveal ${visible ? 'is-visible' : ''} ${className}`}
      style={{ transitionDelay: settled ? '0ms' : `${delay}ms` }}
      onTransitionEnd={handleEnd}
      {...rest}
    >
      {children}
    </Tag>
  )
}
