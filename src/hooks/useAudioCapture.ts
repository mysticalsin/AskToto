/**
 * Renderer-side audio capture hook.
 * Listens for 'start-audio-capture' / 'stop-audio-capture' from main process,
 * captures microphone audio via Web Audio API, and sends PCM chunks back.
 *
 * Capture starts are tagged with a generation id so a stop (or a newer start)
 * that happens while getUserMedia is still pending cannot attach the late
 * stream — otherwise the mic stays live after the user stopped recording.
 */
export function setupAudioCapture() {
  if (!window.api) return

  let mediaStream: MediaStream | null = null
  let audioContext: AudioContext | null = null
  let processor: ScriptProcessorNode | null = null
  let captureId = 0

  const tearDownGraph = () => {
    if (processor) {
      processor.disconnect()
      processor = null
    }
    if (audioContext) {
      audioContext.close().catch(() => {})
      audioContext = null
    }
    if (mediaStream) {
      mediaStream.getTracks().forEach((t) => t.stop())
      mediaStream = null
    }
  }

  const stopCapture = () => {
    captureId += 1
    tearDownGraph()
  }

  const startCapture = async () => {
    stopCapture()
    const myId = captureId

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          sampleRate: 16000,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      })

      if (myId !== captureId) {
        stream.getTracks().forEach((t) => t.stop())
        return
      }

      mediaStream = stream
      audioContext = new AudioContext({ sampleRate: 16000 })
      if (audioContext.state === 'suspended') {
        await audioContext.resume()
      }
      if (myId !== captureId) {
        tearDownGraph()
        return
      }

      const source = audioContext.createMediaStreamSource(mediaStream)

      // ScriptProcessorNode with 4096 buffer (256ms at 16kHz)
      processor = audioContext.createScriptProcessor(4096, 1, 1)

      processor.onaudioprocess = (e) => {
        if (myId !== captureId) return
        const float32Data = e.inputBuffer.getChannelData(0)
        // Convert Float32 [-1,1] to Int16 PCM
        const int16 = new Int16Array(float32Data.length)
        for (let i = 0; i < float32Data.length; i++) {
          const s = Math.max(-1, Math.min(1, float32Data[i]))
          int16[i] = s < 0 ? s * 0x8000 : s * 0x7FFF
        }
        window.api.send('audio-chunk', Array.from(int16))
      }

      source.connect(processor)
      processor.connect(audioContext.destination)
    } catch (err) {
      if (myId !== captureId) return
      tearDownGraph()
      console.error('[AudioCapture] Failed to start:', err)
      const message = err instanceof Error ? err.message : 'Microphone capture failed'
      window.api.send('audio-capture-failed', message)
    }
  }

  const unsubStart = window.api.on('start-audio-capture', () => {
    startCapture()
  })

  const unsubStop = window.api.on('stop-audio-capture', () => {
    stopCapture()
  })

  return () => {
    stopCapture()
    unsubStart()
    unsubStop()
  }
}
