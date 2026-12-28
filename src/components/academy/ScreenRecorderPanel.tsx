import React, { useRef, useState } from 'react';
import { Download, Link2, Square, Trash2, Video } from 'lucide-react';
import { VIDEO_CATALOG } from '../../data/videoCatalog';
import { useI18n } from '../../lib/i18n';
import type { VideoOverride } from '../../types/models';

export function ScreenRecorderPanel({
  isAdmin,
  overrideMap,
  onSaveOverride,
  onRemoveOverride,
  onToast,
}: {
  isAdmin: boolean;
  overrideMap: Record<string, VideoOverride>;
  onSaveOverride: (videoId: string, videoUrl: string, provider: VideoOverride['provider'], label?: string) => Promise<VideoOverride>;
  onRemoveOverride: (videoId: string) => Promise<void>;
  onToast: (type: 'success' | 'error' | 'info', msg: string) => void;
}) {
  const { lang } = useI18n();
  const [recording, setRecording] = useState(false);
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const [selectedVideoId, setSelectedVideoId] = useState(VIDEO_CATALOG[0]?.id || 'brand-intro');
  const [videoUrl, setVideoUrl] = useState('');
  const [provider, setProvider] = useState<VideoOverride['provider']>('mp4');
  const [saving, setSaving] = useState(false);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const startRecording = async () => {
    if (!navigator.mediaDevices?.getDisplayMedia) {
      onToast('error', 'Screen recording is not supported in this browser.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : 'video/webm';
      const recorder = new MediaRecorder(stream, { mimeType });
      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'video/webm' });
        if (recordedUrl) URL.revokeObjectURL(recordedUrl);
        setRecordedUrl(URL.createObjectURL(blob));
        setRecording(false);
        stream.getTracks().forEach((t) => t.stop());
        onToast('success', 'Screen recording finished. Preview or download your .webm file below.');
      };
      stream.getVideoTracks()[0]?.addEventListener('ended', () => {
        if (recorder.state !== 'inactive') recorder.stop();
      });
      recorderRef.current = recorder;
      recorder.start();
      setRecording(true);
      onToast('info', 'Recording started. Switch to any HireSmart AI tab to demonstrate, then click Stop.');
    } catch {
      onToast('info', 'Screen recording cancelled.');
    }
  };

  const stopRecording = () => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
  };

  const handleAttach = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveOverride(selectedVideoId, videoUrl, provider, 'Hosted Video');
      setVideoUrl('');
      onToast('success', 'Real hosted video attached to lesson.');
    } catch (err) {
      onToast('error', (err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      {/* Real Screen Recording Production Tool */}
      <div className="bg-white dark:bg-[#111C38] border border-slate-200 dark:border-[#203159] rounded-2xl p-5 space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#4169E1]/10 text-[#4169E1] dark:text-[#22D3EE] flex items-center justify-center shrink-0">
            <Video className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#101B3D] dark:text-white font-display">Screen Recording Production Studio</h3>
            <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5 leading-relaxed">
              Record real walkthroughs of the live HireSmart AI interface with audio directly in your browser and export clean <code className="font-mono">.webm</code> video files.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {!recording ? (
            <button
              type="button"
              onClick={startRecording}
              className="px-4 py-2 text-xs font-semibold text-white sh-btn-gradient rounded-xl inline-flex items-center gap-2"
            >
              <Video className="w-3.5 h-3.5" /> Start Screen Recording
            </button>
          ) : (
            <button
              type="button"
              onClick={stopRecording}
              className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-xl inline-flex items-center gap-2"
            >
              <Square className="w-3.5 h-3.5 fill-current" /> Stop Recording
            </button>
          )}
          {recordedUrl && (
            <a
              href={recordedUrl}
              download={`hiresmart-${selectedVideoId}.webm`}
              className="px-4 py-2 text-xs font-semibold border border-slate-300 dark:border-[#263A66] rounded-xl inline-flex items-center gap-1.5 hover:border-[#4169E1]"
            >
              <Download className="w-3.5 h-3.5" /> Download .webm
            </a>
          )}
        </div>

        {recordedUrl && (
          <video controls src={recordedUrl} className="w-full rounded-xl border border-slate-200 dark:border-[#203159] bg-black max-h-56" />
        )}
      </div>

      {/* Super Admin Real Hosted Video Integration */}
      <div className="bg-white dark:bg-[#111C38] border border-slate-200 dark:border-[#203159] rounded-2xl p-5 space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <Link2 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#101B3D] dark:text-white font-display">Attach Real Hosted Video URL</h3>
            <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5 leading-relaxed">
              {isAdmin
                ? 'Link any real HTTPS MP4, WebM, YouTube, or Vimeo URL to upgrade a lesson from Interactive Walkthrough to Hosted Video.'
                : 'Super Admins can attach hosted MP4, WebM, YouTube, or Vimeo URLs to any lesson in the academy.'}
            </p>
          </div>
        </div>

        {isAdmin ? (
          <form onSubmit={handleAttach} className="space-y-3 text-xs">
            <select
              value={selectedVideoId}
              onChange={(e) => setSelectedVideoId(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
            >
              {VIDEO_CATALOG.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.title[lang] || v.title.en}
                </option>
              ))}
            </select>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <select
                value={provider}
                onChange={(e) => setProvider(e.target.value as VideoOverride['provider'])}
                className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
              >
                <option value="mp4">Direct MP4</option>
                <option value="webm">Direct WebM</option>
                <option value="youtube">YouTube URL</option>
                <option value="vimeo">Vimeo URL</option>
              </select>
              <input
                required
                type="url"
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder="https://cdn.example.com/intro.mp4"
                className="sm:col-span-2 px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div className="flex items-center justify-between gap-2">
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 text-xs font-semibold text-white sh-btn-gradient rounded-lg disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Attach Hosted Video'}
              </button>
              {overrideMap[selectedVideoId] && (
                <button
                  type="button"
                  onClick={async () => {
                    await onRemoveOverride(selectedVideoId);
                    onToast('info', 'Reverted lesson to Interactive Walkthrough.');
                  }}
                  className="text-xs font-medium text-rose-600 hover:underline inline-flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Remove override
                </button>
              )}
            </div>
          </form>
        ) : (
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0E1830] border border-slate-200 dark:border-[#203159] text-xs text-[#64748B] dark:text-slate-400">
            Currently displaying <strong>{Object.keys(overrideMap).length}</strong> hosted video override(s) and <strong>{VIDEO_CATALOG.length - Object.keys(overrideMap).length}</strong> interactive narrated walkthroughs.
          </div>
        )}
      </div>
    </div>
  );
}
