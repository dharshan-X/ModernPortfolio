import { useEffect, useRef } from 'react'
import { IntroDirector } from './intro/IntroDirector'

export default function LoadingScreen({ onComplete }) {
  const canvasRef = useRef(null)
  const onCompleteRef = useRef(onComplete)

  useEffect(() => {
    onCompleteRef.current = onComplete
  }, [onComplete])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined

    const director = new IntroDirector(canvas, () => {
      onCompleteRef.current?.()
    })
    director.start()

    return () => {
      director.destroy()
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      id="intro-canvas"
      className="intro-canvas"
      aria-hidden="true"
    />
  )
}
