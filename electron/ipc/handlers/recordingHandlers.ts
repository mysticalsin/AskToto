import { IpcMain, ipcMain as ipcMainModule } from 'electron'
import { WindowHelper } from '../../WindowHelper'
import { AudioManager } from '../../audio/AudioManager'
import { Database } from '../../db/database'
import { MeetingSession } from '../../services/MeetingSession'
import { MeetingDetector } from '../../services/MeetingDetector'
import logger from '../../services/Logger'

interface RecordingDependencies {
  windowHelper: WindowHelper
  audioManager: AudioManager
  database: Database
  meetingSession: MeetingSession
  meetingDetector: MeetingDetector
}

export function registerRecordingHandlers(ipcMain: IpcMain, deps: RecordingDependencies) {
  const { windowHelper, audioManager, database, meetingSession, meetingDetector } = deps

  // CRITICAL-1 fix: Receive audio chunks from renderer (PCM Int16 data)
  ipcMainModule.on('audio-chunk', (_event, data: number[]) => {
    if (!audioManager.getIsRecording()) return
    const buffer = Buffer.from(new Int16Array(data).buffer)
    audioManager.addAudioChunk(buffer)
  })

  // Renderer getUserMedia failed after start() already returned success.
  // Roll back the empty meeting so the UI does not keep a fake live session.
  ipcMainModule.on('audio-capture-failed', async (_event, message?: string) => {
    const reason = message || 'Microphone capture failed'
    logger.error('Recording', `Audio capture failed: ${reason}`)
    if (!audioManager.getIsRecording()) return

    const meetingId = meetingSession.id
    try {
      await audioManager.stop()
    } catch (err) {
      logger.error('Recording', 'Failed to stop after capture failure', err)
    }
    meetingDetector.setRecordingState(false)

    if (meetingId != null) {
      try {
        database.deleteMeeting(meetingId)
      } catch (err) {
        logger.error('Recording', 'Failed to delete empty meeting after capture failure', err)
        try {
          database.endMeeting(meetingId)
        } catch (endErr) {
          logger.error('Recording', 'Failed to end meeting after capture failure', endErr)
        }
      }
      // Only clear the session if it still points at the failed meeting.
      // A newer start that raced in should be left intact.
      if (meetingSession.id === meetingId) {
        meetingSession.end()
      }
    }

    windowHelper.sendToOverlay('recording-status', false)
    windowHelper.sendToOverlay(
      'recording-error',
      'Microphone access failed. Recording did not start.'
    )
  })

  ipcMain.handle('toggle-recording', async () => {
    const overlayWindow = windowHelper.getOverlayWindow()
    if (!overlayWindow) return false

    try {
      if (audioManager.getIsRecording()) {
        // Stop recording
        logger.info('Recording', 'Stopping recording')
        await audioManager.stop()
        meetingDetector.setRecordingState(false)

        if (meetingSession.isActive) {
          try {
            database.endMeeting(meetingSession.id!)
          } catch (err) {
            logger.error('Recording', 'Failed to end meeting in DB', err)
          }
          meetingSession.end()
        }

        windowHelper.sendToOverlay('recording-status', false)
        return false
      } else {
        // Start recording
        logger.info('Recording', 'Starting recording')
        const meetingId = database.startMeeting()
        meetingSession.start(meetingId)

        audioManager.setTranscriptCallback((text) => {
          windowHelper.sendToOverlay('transcript-update', text)
          if (meetingSession.isActive) {
            try {
              database.addTranscript(meetingSession.id!, text)
            } catch (err) {
              logger.error('Recording', 'Failed to save transcript', err)
            }
          }
        })

        await audioManager.start(overlayWindow)
        meetingDetector.setRecordingState(true)
        windowHelper.sendToOverlay('recording-status', true)
        return true
      }
    } catch (err: any) {
      logger.error('Recording', 'Recording toggle failed', err)
      windowHelper.sendToOverlay('recording-status', false)
      return false
    }
  })

  ipcMain.handle('start-meeting', async (_event, title?: string) => {
    const meetingId = database.startMeeting(title)
    meetingSession.start(meetingId)
    return meetingId
  })

  ipcMain.handle('end-meeting', async () => {
    if (meetingSession.isActive) {
      try {
        database.endMeeting(meetingSession.id!)
      } catch (err) {
        logger.error('Recording', 'Failed to end meeting', err)
      }
      meetingSession.end()
    }
    return true
  })

  // MAJOR-9 fix: get-audio-devices handler (avoids hanging promise)
  ipcMain.handle('get-audio-devices', async () => {
    return []
  })
}
