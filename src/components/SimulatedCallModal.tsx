import React, { useEffect, useState } from 'react';
import {
  Mic,
  MicOff,
  PhoneCall,
  PhoneOff,
  Shield,
  Video,
  VideoOff,
} from 'lucide-react';

export interface CallSessionState {
  peerName: string;
  peerSubtitle: string;
  clinicRoomId: string;
  mode: 'audio' | 'video';
  phase: 'incoming' | 'active';
}

interface SimulatedCallModalProps {
  call: CallSessionState;
  onAccept: () => void;
  onEnd: () => void;
}

export const SimulatedCallModal: React.FC<SimulatedCallModalProps> = ({
  call,
  onAccept,
  onEnd,
}) => {
  const [muted, setMuted] = useState(false);
  const [cameraOn, setCameraOn] = useState(call.mode === 'video');
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    setCameraOn(call.mode === 'video');
    setSeconds(0);
  }, [call]);

  useEffect(() => {
    if (call.phase !== 'active') return;
    const timer = window.setInterval(() => {
      setSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [call.phase]);

  const formatDuration = (total: number) => {
    const mins = String(Math.floor(total / 60)).padStart(2, '0');
    const secs = String(total % 60).padStart(2, '0');
    return `${mins}:${secs}`;
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-lg rounded-3xl border border-slate-700 bg-[#0A1730] text-white overflow-hidden shadow-2xl">
        {/* Top Demo Privacy Banner */}
        <div className="px-5 py-3 bg-[#0E2042] border-b border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-sky-300 font-medium">
            <Shield className="w-4 h-4 shrink-0" />
            <span>Simulated Demo Call · Personal Phone Numbers Hidden</span>
          </div>
          <span className="text-xs font-mono-num text-slate-300">
            {call.clinicRoomId}
          </span>
        </div>

        {/* Main Video / Audio Viewport */}
        <div className="p-6 sm:p-8 flex flex-col items-center text-center">
          {call.phase === 'active' && cameraOn ? (
            <div className="w-full h-56 rounded-2xl bg-gradient-to-br from-[#102954] to-[#071022] border border-sky-500/30 relative flex flex-col items-center justify-center mb-5 overflow-hidden">
              <div className="w-20 h-20 rounded-full bg-sky-500/20 border border-sky-400/40 flex items-center justify-center text-2xl font-display font-bold text-sky-200">
                {call.peerName.slice(0, 2).toUpperCase()}
              </div>
              <p className="mt-3 text-sm font-semibold text-white">{call.peerName}</p>
              <p className="text-xs text-sky-300">Simulated Video Stream Active</p>

              {/* Self PIP preview */}
              <div className="absolute bottom-3 right-3 w-24 h-16 rounded-xl bg-slate-900/90 border border-slate-700 flex items-center justify-center text-[11px] text-slate-300">
                You (Demo Cam)
              </div>
            </div>
          ) : (
            <div className="my-4 relative">
              <div className="w-28 h-28 rounded-full bg-sky-500/15 border-2 border-sky-400/50 flex items-center justify-center text-3xl font-display font-bold text-sky-200">
                {call.peerName.slice(0, 2).toUpperCase()}
              </div>
            </div>
          )}

          <h2 className="font-display text-2xl font-bold text-white">
            {call.peerName}
          </h2>
          <p className="text-sm text-slate-300 mt-1">{call.peerSubtitle}</p>

          <p className="mt-3 text-sm font-mono-num text-sky-300">
            {call.phase === 'incoming'
              ? `Incoming Simulated ${call.mode === 'video' ? 'Video' : 'Audio'} Call...`
              : `Connected · ${formatDuration(seconds)}`}
          </p>

          {/* Controls */}
          {call.phase === 'incoming' ? (
            <div className="mt-8 flex items-center justify-center gap-6">
              <button
                type="button"
                onClick={onEnd}
                className="flex flex-col items-center gap-2 cursor-pointer"
              >
                <span className="w-14 h-14 rounded-full bg-rose-600 hover:bg-rose-500 flex items-center justify-center transition-colors">
                  <PhoneOff className="w-6 h-6 text-white" />
                </span>
                <span className="text-xs text-slate-300">Reject</span>
              </button>
              <button
                type="button"
                onClick={onAccept}
                className="flex flex-col items-center gap-2 cursor-pointer"
              >
                <span className="w-14 h-14 rounded-full bg-emerald-600 hover:bg-emerald-500 flex items-center justify-center transition-colors">
                  <PhoneCall className="w-6 h-6 text-white" />
                </span>
                <span className="text-xs text-slate-300">Accept</span>
              </button>
            </div>
          ) : (
            <div className="mt-8 flex items-center justify-center gap-4">
              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                aria-label={muted ? 'Unmute microphone' : 'Mute microphone'}
                className={`min-h-[48px] min-w-[48px] px-4 rounded-2xl border flex items-center gap-2 text-xs font-semibold cursor-pointer transition-colors ${
                  muted
                    ? 'bg-amber-500/20 border-amber-400/50 text-amber-200'
                    : 'bg-slate-800/90 border-slate-700 text-white hover:bg-slate-800'
                }`}
              >
                {muted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                <span>{muted ? 'Muted' : 'Mic On'}</span>
              </button>

              <button
                type="button"
                onClick={() => setCameraOn((c) => !c)}
                aria-label={cameraOn ? 'Disable camera' : 'Enable camera'}
                className={`min-h-[48px] min-w-[48px] px-4 rounded-2xl border flex items-center gap-2 text-xs font-semibold cursor-pointer transition-colors ${
                  cameraOn
                    ? 'bg-sky-500/20 border-sky-400/50 text-sky-200'
                    : 'bg-slate-800/90 border-slate-700 text-slate-300 hover:bg-slate-800'
                }`}
              >
                {cameraOn ? <Video className="w-4 h-4" /> : <VideoOff className="w-4 h-4" />}
                <span>{cameraOn ? 'Cam On' : 'Cam Off'}</span>
              </button>

              <button
                type="button"
                onClick={onEnd}
                aria-label="End call"
                className="min-h-[48px] px-5 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white flex items-center gap-2 text-xs font-semibold cursor-pointer transition-colors"
              >
                <PhoneOff className="w-4 h-4" />
                <span>End Call</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
