'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import confetti from 'canvas-confetti'
import { Button } from '@/components/ui/button'
import { Shuffle, Camera, RefreshCcw, CheckCircle } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { FilesetResolver, FaceLandmarker, FaceLandmarkerResult } from '@mediapipe/tasks-vision'
import { EMOJI_CHALLENGES, EmojiId, THRESHOLDS } from '@/constants/emojis'
import { evaluateChallenge as evaluateChallengeLib } from '@/lib/evaluate'
import { cn } from '@/lib/utils'

type Challenge = {
  id: EmojiId
  emoji: string
  label: string
}

const CHALLENGES: Challenge[] = EMOJI_CHALLENGES as Challenge[]

type Props = {
  onVerified?: () => void
  className?: string
}

export default function EmoCaptcha({ onVerified, className }: Props) {
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const landmarkerImageRef = useRef<FaceLandmarker | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [verified, setVerified] = useState(false)
  const [activeChallenge, setActiveChallenge] = useState<Challenge>(CHALLENGES[0])
  const [hasMounted, setHasMounted] = useState(false)
  const [photoUrl, setPhotoUrl] = useState<string | null>(null)
  const [analyzing, setAnalyzing] = useState(false)
  const [showResultModal, setShowResultModal] = useState(false)
  const [engine, setEngine] = useState<'mediapipe' | 'gemini'>('gemini')
  const [lastConfidence, setLastConfidence] = useState<number | null>(null)
  const [lastReasons, setLastReasons] = useState<string[] | null>(null)
  const [lastModel, setLastModel] = useState<string | null>(null)

  const scoreCategory = (
    score: number | null
  ): { label: string; color: string } => {
    if (score === null) return { label: '—', color: 'text-gray-500' }
    if (score >= 0.85) return { label: 'Excellent', color: 'text-emerald-500' }
    if (score >= 0.7) return { label: 'Good', color: 'text-lime-500' }
    if (score >= 0.6) return { label: 'Pass', color: 'text-yellow-500' }
    if (score >= 0.4) return { label: 'Low', color: 'text-orange-500' }
    return { label: 'Poor', color: 'text-red-500' }
  };

  const scoreStroke = (score: number | null): string => {
    if (score === null) return '#9ca3af' // gray-400
    if (score >= 0.85) return '#10b981' // emerald-500
    if (score >= 0.7) return '#84cc16' // lime-500
    if (score >= 0.6) return '#f59e0b' // amber-500
    if (score >= 0.4) return '#f97316' // orange-500
    return '#ef4444' // red-500
  }

  const scoreFill = (score: number | null): string => scoreStroke(score)

  const restartCamera = useCallback(async () => {
    const video = videoRef.current
    if (!video) return
    try {
      const old = (video.srcObject as MediaStream) || null
      if (old) {
        old.getTracks().forEach((t) => t.stop())
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 640 },
          height: { ideal: 480 },
        },
        audio: false,
      })
      video.srcObject = stream
      await video.play()
    } catch (e: unknown) {
      console.error('Failed to restart camera:', e)
      setError('Failed to access camera. Please check permissions.')
    }
  }, [])

  const pickNewChallenge = useCallback(() => {
    const remaining = CHALLENGES.filter((c) => c.id !== activeChallenge.id)
    const next = remaining.length > 0 ? remaining[Math.floor(Math.random() * remaining.length)] : CHALLENGES[0]
    setActiveChallenge(next)
    setVerified(false)
    setPhotoUrl(null)
    setLastConfidence(null)
    setLastReasons(null)
    setLastModel(null)
    void restartCamera()
  }, [activeChallenge.id, restartCamera])

  // FIX 2: Pick a random challenge *after* the component has mounted on the client.
  // This ensures the server and client render the same initial UI, fixing the bug.
  useEffect(() => {
    setHasMounted(true) // Mark that we are now on the client
    setActiveChallenge(
      CHALLENGES[Math.floor(Math.random() * CHALLENGES.length)]
    )
  }, [])

  useEffect(() => {
    const originalError = console.error
    const filtered = (...args: unknown[]) => {
      const first = args[0]
      if (
        typeof first === 'string' &&
        (first.startsWith('INFO: Created TensorFlow Lite') ||
          first.startsWith('INFO: Successfully resolved delegate'))
      ) {
        return
      }
      originalError.apply(console, args as [])
    }
    console.error = filtered as typeof console.error
    return () => {
      console.error = originalError
    }
  }, [])

  const setup = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 640 },
          height: { ideal: 480 },
        },
        audio: false,
      })
      if (!videoRef.current) return
      videoRef.current.srcObject = stream
      await videoRef.current.play()
      const filesetResolver = await FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm'
      )
      let landmarkerImage: FaceLandmarker | null = null
      try {
        landmarkerImage = await FaceLandmarker.createFromOptions(
          filesetResolver,
          {
            baseOptions: {
              delegate: 'GPU',
              modelAssetPath:
                'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/latest/face_landmarker.task',
            },
            runningMode: 'IMAGE',
            numFaces: 1,
            outputFaceBlendshapes: true,
            outputFacialTransformationMatrixes: false,
          }
        )
      } catch {
        landmarkerImage = await FaceLandmarker.createFromOptions(
          filesetResolver,
          {
            baseOptions: {
              modelAssetPath:
                'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/latest/face_landmarker.task',
            },
            runningMode: 'IMAGE',
            numFaces: 1,
            outputFaceBlendshapes: true,
            outputFacialTransformationMatrixes: false,
          }
        )
      }
      landmarkerImageRef.current = landmarkerImage
      setLoading(false)
    } catch (e: unknown) {
      console.error(e)
      const message =
        e instanceof Error
          ? e.message
          : 'Failed to access camera or initialize face landmarker.'
      setError(message)
      setLoading(false)
    }
  }, [])

  const cleanup = useCallback(() => {
    const video = videoRef.current
    if (video?.srcObject) {
      ;(video.srcObject as MediaStream).getTracks().forEach((t) => t.stop())
      video.srcObject = null
    }
    landmarkerImageRef.current?.close()
    landmarkerImageRef.current = null
  }, [])

  useEffect(() => {
    setup()
    return () => cleanup()
  }, [setup, cleanup])

  const evaluateChallenge = useCallback(
    (result: FaceLandmarkerResult) =>
      evaluateChallengeLib(activeChallenge, result),
    [activeChallenge]
  )

  const doCapture = useCallback(async () => {
    const video = videoRef.current
    if (!video) return
    const w = video.videoWidth || 640
    const h = video.videoHeight || 480
    const temp = document.createElement('canvas')
    temp.width = w
    temp.height = h
    const ctx = temp.getContext('2d')
    if (!ctx) return
    ctx.drawImage(video, 0, 0, w, h)
    const url = temp.toDataURL('image/jpeg', 0.9)
    setPhotoUrl(url)

    setAnalyzing(true)
    try {
      if (engine === 'mediapipe') {
        const landmarker = landmarkerImageRef.current
        if (!landmarker) return
        const result = landmarker.detect(temp)
        const { matched, confidence } = evaluateChallenge(result)
        setLastConfidence(Math.round(confidence * 100) / 100)
        setLastReasons(null)
        if (confidence >= THRESHOLDS.instantPass || matched) {
          setVerified(true)
          onVerified?.()
          setTimeout(() => {
            confetti({ particleCount: 120, spread: 70, origin: { y: 0.6 } })
          }, 0)
        } else {
          setVerified(false)
        }
      } else {
        try {
          const res = await fetch('/api/score', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              imageDataUrl: url,
              challenge: activeChallenge,
            }),
          })
          if (!res.ok) throw new Error(`API error ${res.status}`)
          const data = await res.json()
          console.log('[Gemini score client]', data)
          const matched = Boolean(data?.matched)
          const confidence = Number(data?.confidence) || 0
          setLastConfidence(Math.round(confidence * 100) / 100)
          const reasons = Array.isArray(data?.reasons) ? data.reasons : null
          setLastReasons(reasons)
          setLastModel(typeof data?.model === 'string' ? data.model : null)
          if (matched || confidence >= THRESHOLDS.instantPass) {
            setVerified(true)
            onVerified?.()
            setTimeout(() => {
              confetti({ particleCount: 120, spread: 70, origin: { y: 0.6 } })
            }, 0)
          } else {
            setVerified(false)
          }
        } catch (err) {
          console.warn('Falling back to on-device engine due to Gemini API error:', err)
          setEngine('mediapipe')
          const landmarker = landmarkerImageRef.current
          if (landmarker) {
            const result = landmarker.detect(temp)
            const { matched, confidence } = evaluateChallenge(result)
            setLastConfidence(Math.round(confidence * 100) / 100)
            setLastReasons(null)
            if (confidence >= THRESHOLDS.instantPass || matched) {
              setVerified(true)
              onVerified?.()
              setTimeout(() => {
                confetti({ particleCount: 120, spread: 70, origin: { y: 0.6 } })
              }, 0)
            } else {
              setVerified(false)
            }
          }
        }
      }
    } finally {
      setAnalyzing(false)
      setShowResultModal(true)
    }
  }, [engine, activeChallenge, evaluateChallenge, onVerified])

  const capturePhoto = useCallback(async () => {
    if (analyzing) return
    await doCapture()
  }, [analyzing, doCapture])
  
  // Don't render anything until the component has mounted on the client
  if (!hasMounted) {
    return null
  }

  // Define button visibility control
  const canShowButtons = !loading && !error

  return (
    <div className={cn('w-full max-w-screen-md mx-auto px-4 sm:px-6', className)}>
      <div className="my-6 md:my-10 w-full">
        <div className="flex flex-col fade-in-up">
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-xl p-8 overflow-hidden dark:border dark:border-slate-800 relative backdrop-blur-sm border border-slate-200 transition-all duration-300 hover:shadow-blue-500/10 hover:border-blue-500/20">
            {/* 3D Effect Elements */}
            <div className="absolute -top-10 -left-10 w-40 h-40 bg-blue-500/10 rounded-full blur-3xl"></div>
            <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-purple-500/10 rounded-full blur-3xl"></div>
            <div className="absolute inset-0 bg-white/70 dark:bg-gray-900/70 backdrop-blur-sm rounded-2xl -z-10"></div>
            
            {/* Header */}
            <div className="mb-6">
              <div className="text-sm uppercase font-bold tracking-wider text-slate-500 dark:text-slate-400">
                CHALLENGE
              </div>
              <div className="text-2xl font-bold text-slate-900 dark:text-white">
                Match the emoji
              </div>
            </div>

            {/* Emoji Display */}
            <div className="flex flex-col items-center justify-center gap-6 text-center mb-8 relative">
              <div className="absolute inset-0 bg-gradient-to-r from-blue-500/0 via-blue-500/5 to-purple-500/0 rounded-full blur-3xl -z-10"></div>
              <div className="animate-float select-none bg-transparent text-9xl emoji-display text-center relative" aria-label={activeChallenge.label} suppressHydrationWarning>
                <div className="absolute -inset-4 bg-gradient-to-r from-blue-500/0 via-blue-500/10 to-purple-500/0 rounded-full blur-xl -z-10 animate-pulse-slow"></div>
                {activeChallenge.emoji || '😊'}
              </div>
              <div className="transform hover:scale-105 transition-all duration-300">
                <div className="text-2xl font-bold text-slate-900 dark:text-white">
                  {activeChallenge.label}
                </div>
                <div className="mt-2 text-base text-slate-500 dark:text-slate-400">
                  Tap capture to verify
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-4 mb-4">
              <Button
                variant="outline"
                onClick={pickNewChallenge}
                disabled={loading || analyzing}
                className="flex-1 h-12 gap-2 rounded-full text-base font-medium bg-white dark:bg-gray-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-gray-700 transition-all duration-300 hover:shadow-lg hover:shadow-blue-500/10 group relative overflow-hidden"
              >
                <span className="absolute inset-0 w-full h-full bg-gradient-to-r from-blue-500/0 via-blue-500/10 to-blue-500/0 opacity-0 group-hover:opacity-100 transform translate-x-full group-hover:translate-x-0 transition-all duration-700"></span>
                <Shuffle className="h-5 w-5 group-hover:rotate-12 transition-transform" /> Shuffle Emoji
              </Button>
              
              <Button
                onClick={capturePhoto}
                disabled={loading || analyzing || Boolean(photoUrl)}
                className="flex-1 h-12 gap-2 rounded-full text-base font-medium bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 dark:from-blue-600 dark:to-blue-700 dark:hover:from-blue-700 dark:hover:to-blue-800 text-white transition-all duration-300 hover:shadow-lg hover:shadow-blue-500/30 transform hover:-translate-y-1 group"
              >
                <Camera className="h-5 w-5 group-hover:scale-110 transition-transform" /> Capture & Verify
              </Button>
            </div>
            
            {/* Camera View / Image */}
            <div className="relative w-full aspect-[16/9] rounded-xl overflow-hidden bg-gradient-to-br from-slate-800 via-slate-900 to-black border border-slate-700/50 shadow-lg group transition-all duration-300 hover:shadow-blue-500/20">
              <div className="absolute inset-0 bg-grid-white/5 bg-grid-8 mask-radial-gradient opacity-30"></div>
              <div className="absolute -inset-0.5 bg-gradient-to-r from-blue-500/0 via-blue-500/30 to-purple-500/0 opacity-0 group-hover:opacity-100 blur-sm transition-opacity duration-500"></div>
              
              {photoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={photoUrl}
                  alt="Captured"
                  className="absolute inset-0 h-full w-full object-cover"
                />
              ) : (
                <video
                  ref={videoRef}
                  className="absolute inset-0 h-full w-full object-cover"
                  playsInline
                  muted
                  autoPlay
                />
              )}
              
              {loading && (
                <>
                  <div className="absolute inset-0 grid place-items-center text-sm text-white/90 backdrop-blur-sm">
                    <div className="flex flex-col items-center">
                      <div className="h-12 w-12 rounded-full border-2 border-blue-500/30 border-t-blue-500 animate-spin mb-3"></div>
                      <div className="text-white font-medium tracking-wide">Initializing camera and model…</div>
                    </div>
                  </div>
                  <div className="animate-pulse absolute inset-0 bg-gradient-to-b from-blue-500/20 via-transparent to-transparent opacity-50"></div>
                </>
              )}
              
              {analyzing && (
                <div className="absolute inset-0 z-10 grid place-items-center bg-black/40 backdrop-blur-md" role="status" aria-live="polite">
                  <div className="flex flex-col items-center gap-4 rounded-xl bg-white/90 dark:bg-gray-800/90 px-8 py-6 text-gray-800 dark:text-white shadow-xl border border-white/20">
                    <div className="relative">
                      <div className="h-16 w-16 rounded-full border-4 border-blue-300/30 border-t-blue-500 animate-spin"></div>
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="h-8 w-8 rounded-full border-4 border-purple-300/30 border-t-purple-500 animate-spin"></div>
                      </div>
                    </div>
                    <div className="text-base font-medium">Analyzing expression...</div>
                  </div>
                </div>
              )}
            </div>
            
            {/* Error message */}
            {error && (
              <div className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm font-medium text-red-600 dark:bg-red-900/20 dark:text-red-400">
                {error}
              </div>
            )}
            
            {/* Retake photo button */}
            {canShowButtons && photoUrl && !analyzing && (
              <Button
                variant="outline"
                onClick={() => {
                  setPhotoUrl(null)
                  void restartCamera()
                }}
                className="mt-4 w-full h-12 gap-2 rounded-full text-base font-medium border-slate-200 dark:border-slate-700 dark:bg-gray-800 dark:text-slate-200 dark:hover:bg-gray-700 transition-all duration-300 hover:shadow-lg hover:shadow-red-500/10 group relative overflow-hidden"
              >
                <span className="absolute inset-0 w-full h-full bg-gradient-to-r from-red-500/0 via-red-500/10 to-red-500/0 opacity-0 group-hover:opacity-100 transform translate-x-full group-hover:translate-x-0 transition-all duration-700"></span>
                <RefreshCcw className="h-5 w-5 group-hover:rotate-180 transition-transform duration-500" /> Retake Photo
              </Button>
            )}
          </div>
        </div>
      </div>

      <Dialog
        open={showResultModal}
        onOpenChange={(open) => {
          setShowResultModal(open)
          if (!open) {
            setPhotoUrl(null);
            setLastConfidence(null);
            setLastReasons(null);
            setVerified(false);
            void restartCamera()
          }
        }}
      >
        <DialogContent className="p-10 bg-white dark:bg-gray-900 dark:text-white rounded-xl border border-slate-200 dark:border-slate-700 shadow-xl backdrop-blur-sm relative">
          <div className="absolute -top-10 -left-10 w-40 h-40 bg-blue-500/10 rounded-full blur-3xl -z-10"></div>
          <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-purple-500/10 rounded-full blur-3xl -z-10"></div>
          <div className="absolute inset-0 bg-white/70 dark:bg-gray-900/70 backdrop-blur-sm rounded-xl -z-10"></div>
          
          <DialogHeader className="gap-1 mb-4">
            <DialogTitle className="text-2xl mb-0">
              {verified ? 'Verification Passed!' : 'Verification Failed'}
            </DialogTitle>
            <DialogDescription className="text-base mt-0">
              {verified
                ? "Great job! You've been verified as a human."
                : 'Your expression did not match. Please try again.'}
            </DialogDescription>
          </DialogHeader>
          
          {(lastConfidence !== null ||
            (lastReasons && lastReasons.length > 0)) && (
            <div className="flex items-start justify-center gap-6 text-left">
              {lastConfidence !== null && (
                <div className="flex flex-col items-center">
                  <div className="relative w-24 h-24">
                    <div className="absolute inset-0 rounded-full" style={{ background: scoreFill(lastConfidence), opacity: 0.12 }} />
                    <div className="absolute inset-0 rounded-full" style={{ boxShadow: `inset 0 0 0 6px ${scoreStroke(lastConfidence)}22` }} />
                    <div className="absolute inset-0 rounded-full animate-pulse-slow" style={{ boxShadow: `0 0 20px ${scoreStroke(lastConfidence)}44` }} />
                    <div className="absolute inset-0 grid place-items-center">
                      <div className="text-3xl font-semibold" style={{ color: scoreStroke(lastConfidence) }}>
                        {Math.round((lastConfidence || 0) * 100)}
                      </div>
                    </div>
                  </div>
                  <div className={`mt-1 text-sm font-semibold ${scoreCategory(lastConfidence).color}`}>
                    {scoreCategory(lastConfidence).label}
                  </div>
                </div>
              )}
              {lastReasons && lastReasons.length > 0 && (
                <div className="max-w-sm text-sm text-gray-700 dark:text-gray-300">
                  <div className="mb-1 font-medium">AI Feedback:</div>
                  <ul className="list-inside list-disc space-y-0.5 text-left">
                    {lastReasons.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
          
          <DialogFooter className="sm:justify-center mt-4">
            {verified ? (
              <Button
                variant="outline"
                onClick={() => setShowResultModal(false)}
                className="h-12 w-full gap-2 rounded-full bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-base text-white shadow-lg hover:shadow-emerald-500/30 transition-all duration-300 transform hover:-translate-y-1 group"
              >
                <CheckCircle className="h-5 w-5 group-hover:scale-110 transition-transform" /> Continue
              </Button>
            ) : (
              <Button
                variant="outline"
                onClick={() => {
                  setShowResultModal(false)
                }}
                className="h-12 w-full gap-2 rounded-full bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-base text-white shadow-lg hover:shadow-blue-500/30 transition-all duration-300 transform hover:-translate-y-1 group"
              >
                <RefreshCcw className="h-5 w-5 group-hover:rotate-180 transition-transform duration-500" /> Try Again
              </Button>
            )}
          </DialogFooter>
          
          {lastModel && (
            <div className="text-center text-xs text-gray-500 dark:text-gray-400 mt-4">
              Powered by MediaPipe and Gemini
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
