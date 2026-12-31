import { Mic, Play, Square, Volume2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';

interface ShadowReadRecorderProps {
  questionId: string;
  onPlayModel: () => void;
}

const MAX_RECORD_SECONDS = 8;

export function isShadowReadSupported(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices?.getUserMedia) &&
    typeof MediaRecorder !== 'undefined'
  );
}

/**
 * 純前端跟讀錄音比對元件（零伺服器上傳、零永久儲存、零 PII）。
 * 音訊 Blob 僅暫存於記憶體，於重錄、換題或元件卸載時立即呼叫 URL.revokeObjectURL()。
 */
export function ShadowReadRecorder({ questionId, onPlayModel }: ShadowReadRecorderProps) {
  const supported = isShadowReadSupported();
  const [recording, setRecording] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(MAX_RECORD_SECONDS);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const playbackRef = useRef<HTMLAudioElement | null>(null);

  const revokeCurrentAudio = useCallback(() => {
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
    setAudioUrl(null);
  }, []);

  const stopRecordingInternal = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      try {
        recorderRef.current.stop();
      } catch {
        // Ignore stop errors if stream already ended
      }
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setRecording(false);
  }, []);

  useEffect(() => {
    // 換題或卸載時立即停止錄音並釋放記憶體 Blob URL
    return () => {
      stopRecordingInternal();
      revokeCurrentAudio();
    };
  }, [questionId, revokeCurrentAudio, stopRecordingInternal]);

  if (!supported) return null;

  const handleToggleRecord = async () => {
    setErrorMsg(null);
    if (recording) {
      stopRecordingInternal();
      return;
    }
    revokeCurrentAudio();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        chunksRef.current = [];
        if (blob.size > 0) {
          const url = URL.createObjectURL(blob);
          audioUrlRef.current = url;
          setAudioUrl(url);
        }
      };

      recorder.start();
      setRecording(true);
      setSecondsLeft(MAX_RECORD_SECONDS);

      timerRef.current = window.setInterval(() => {
        setSecondsLeft((prev) => {
          if (prev <= 1) {
            stopRecordingInternal();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } catch {
      stopRecordingInternal();
      setErrorMsg('未取得麥克風權限，可略過跟讀或於瀏覽器設定中開啟麥克風。');
    }
  };

  const handlePlayMine = () => {
    if (!audioUrl) return;
    if (!playbackRef.current) {
      playbackRef.current = new Audio(audioUrl);
    } else {
      playbackRef.current.src = audioUrl;
    }
    void playbackRef.current.play().catch(() => {
      setErrorMsg('無法播放錄音，請再錄一次試試看。');
    });
  };

  return (
    <div className="mt-2 flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={() => void handleToggleRecord()}
        aria-pressed={recording}
        className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-black transition ${
          recording
            ? 'border-rose-400 bg-rose-600 text-white'
            : 'border-emerald-300 bg-white text-emerald-800 hover:bg-emerald-50'
        }`}
      >
        {recording ? <Square className="h-3.5 w-3.5 fill-white" /> : <Mic className="h-3.5 w-3.5" />}
        <span>{recording ? `停止錄音（剩 ${secondsLeft}s）` : '換我唸唸看'}</span>
      </button>

      {audioUrl && (
        <>
          <button
            type="button"
            onClick={handlePlayMine}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-sky-300 bg-white px-3 py-1.5 text-xs font-black text-sky-800 hover:bg-sky-50"
          >
            <Play className="h-3.5 w-3.5" />
            <span>聽我的錄音</span>
          </button>
          <button
            type="button"
            onClick={onPlayModel}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-violet-300 bg-white px-3 py-1.5 text-xs font-black text-violet-800 hover:bg-violet-50"
          >
            <Volume2 className="h-3.5 w-3.5" />
            <span>聽標準音</span>
          </button>
        </>
      )}

      {errorMsg && (
        <span className="w-full text-xs font-bold text-amber-800" role="note">
          {errorMsg}
        </span>
      )}
    </div>
  );
}
