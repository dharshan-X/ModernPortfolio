import { useEffect, useRef } from 'react'
import { VoxelShaderEngine } from './background/VoxelShaderEngine'

export default function VoxelBackgroundShader({ paused = false, engineRef: externalEngineRef = null }) {
  const canvasRef = useRef(null)
  const engineRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined

    const engine = new VoxelShaderEngine(canvas)
    engineRef.current = engine
    if (externalEngineRef) {
      externalEngineRef.current = engine
    }
    engine.setPaused(paused)
    engine.start()

    return () => {
      engine.destroy()
      engineRef.current = null
      if (externalEngineRef) {
        externalEngineRef.current = null
      }
    }
  }, [externalEngineRef])

  useEffect(() => {
    engineRef.current?.setPaused(paused)
  }, [paused])

  return (
    <div className="fixed inset-0 w-screen h-screen z-0 pointer-events-none select-none overflow-hidden">
      <canvas
        ref={canvasRef}
        className="block w-full h-full [image-rendering:pixelated]"
        aria-hidden="true"
      />
      {/* Light monochrome veil preserves exact shader silhouette while keeping dark text legible */}
      <div className="absolute inset-0 bg-[#d7d6d5]/[0.80]" aria-hidden="true" />
    </div>
  )
}
