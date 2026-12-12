import React, { useEffect, useRef, useState } from 'react';
import {
  Bot,
  Mic,
  MicOff,
  Send,
  ShieldAlert,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { apiRequest } from '../api';
import type { ChatbotSettings, ChatMessage, LanguageCode } from '../types';
import { t } from '../i18n/translations';

interface AiHealthChatbotProps {
  userId: string;
  language: LanguageCode;
  settings: ChatbotSettings | null;
}

const SAMPLE_PROMPTS: Record<LanguageCode, string[]> = {
  en: [
    'What are general comfort measures for a mild fever?',
    'How can I reduce digital eye strain from laptop screens?',
    'What causes common tension headaches and when to see a doctor?',
    'Share daily wellness habits for better sleep and hydration.',
  ],
  hi: [
    'हल्के बुखार में सामान्य देखभाल के क्या उपाय हैं?',
    'लैपटॉप या मोबाइल से आंखों की थकान कैसे कम करें?',
    'सिरदर्द के सामान्य कारण क्या हैं और डॉक्टर से कब मिलें?',
    'बेहतर नींद और पानी की पूर्ति के लिए दैनिक सुझाव बताएं।',
  ],
};

export const AiHealthChatbot: React.FC<AiHealthChatbotProps> = ({
  userId,
  language,
  settings,
}) => {
  const storageKey = `aihc_chat_history_${userId}`;
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) return JSON.parse(saved) as ChatMessage[];
    } catch {
      // ignore storage errors
    }
    return [];
  });

  const [mode, setMode] = useState<'demo' | 'ai'>(
    settings?.geminiConfigured && settings.defaultMode === 'ai' ? 'ai' : 'demo'
  );
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  const bottomRef = useRef<HTMLDivElement | null>(null);
  const recognitionRef = useRef<unknown>(null);

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(messages));
    } catch {
      // ignore storage errors
    }
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, storageKey]);

  useEffect(() => {
    return () => {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleSend = async (overrideText?: string) => {
    const text = (overrideText ?? input).trim();
    if (!text || loading) return;

    setError(null);
    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}-u`,
      sender: 'user',
      text,
      mode,
      language,
      timestamp: new Date().toISOString(),
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    if (!overrideText) setInput('');
    setLoading(true);

    try {
      const res = await apiRequest<{
        reply: string;
        mode: 'demo' | 'ai';
        language: LanguageCode;
      }>('/api/chat', {
        method: 'POST',
        body: JSON.stringify({
          message: text,
          mode,
          language,
          history: nextHistory.slice(-6).map((m) => ({
            sender: m.sender,
            text: m.text,
          })),
        }),
      });

      const assistantMsg: ChatMessage = {
        id: `msg-${Date.now()}-a`,
        sender: 'assistant',
        text: res.reply,
        mode: res.mode,
        language: res.language,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to reach AI assistant. Try Demo Mode.'
      );
    } finally {
      setLoading(false);
    }
  };

  const toggleVoiceInput = () => {
    if (listening) {
      const rec = recognitionRef.current as { stop?: () => void } | null;
      rec?.stop?.();
      setListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
    };

    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setError(
        language === 'hi'
          ? 'इस ब्राउज़र में वॉइस इनपुट समर्थित नहीं है। कृपया टाइप करके पूछें।'
          : 'Voice input (Web Speech API) is not supported in this browser. Please type your question.'
      );
      return;
    }

    setError(null);
    const recognition = new SpeechRec();
    recognition.lang = language === 'hi' ? 'hi-IN' : 'en-IN';
    recognition.interimResults = false;
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript) {
        setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
    };
    recognition.onerror = () => {
      setListening(false);
      setError('Microphone capture failed or permission was denied.');
    };
    recognition.onend = () => {
      setListening(false);
    };
    recognitionRef.current = recognition;
    setListening(true);
    recognition.start();
  };

  const toggleSpeak = (msg: ChatMessage) => {
    if (!('speechSynthesis' in window)) {
      setError('Text-to-Speech is not supported in this browser.');
      return;
    }
    if (speakingId === msg.id) {
      window.speechSynthesis.cancel();
      setSpeakingId(null);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(msg.text);
    utterance.lang = msg.language === 'hi' ? 'hi-IN' : 'en-IN';
    utterance.onend = () => setSpeakingId(null);
    utterance.onerror = () => setSpeakingId(null);
    setSpeakingId(msg.id);
    window.speechSynthesis.speak(utterance);
  };

  const handleClearChat = () => {
    setMessages([]);
    try {
      localStorage.removeItem(storageKey);
    } catch {
      // ignore
    }
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingId(null);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-11rem)] lg:h-[calc(100vh-7.5rem)] rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B35] overflow-hidden">
      {/* Header Toolbar */}
      <div className="px-4 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-sky-500/15 text-sky-500 flex items-center justify-center shrink-0">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display font-bold text-base text-slate-900 dark:text-white">
              {t(language, 'chatTitle')}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {language === 'hi'
                ? 'हिन्दी और अंग्रेज़ी में शैक्षिक स्वास्थ्य मार्गदर्शन'
                : 'Educational wellness guidance in English & Hindi'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Mode Segmented Toggle */}
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#081226] border border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setMode('demo')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                mode === 'demo'
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {t(language, 'chatDemoMode')}
            </button>
            <button
              type="button"
              onClick={() => setMode('ai')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                mode === 'ai'
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {t(language, 'chatAiMode')}
            </button>
          </div>

          <button
            type="button"
            onClick={handleClearChat}
            className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:border-rose-500/50 hover:text-rose-500 cursor-pointer whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{t(language, 'chatClear')}</span>
          </button>
        </div>
      </div>

      {/* Clinical Safety Banner */}
      <div className="px-4 sm:px-6 py-2.5 bg-amber-500/10 border-b border-amber-500/20 flex items-center gap-2.5 text-xs text-amber-800 dark:text-amber-200">
        <ShieldAlert className="w-4 h-4 shrink-0 text-amber-500" />
        <span>
          {language === 'hi'
            ? settings?.safetyBannerTextHi ||
              'केवल शैक्षिक डेमो सहायक। यह बीमारी का निदान नहीं करता, दवा नहीं लिखता और डॉक्टर का विकल्प नहीं है।'
            : settings?.safetyBannerText ||
              'Educational Demo Assistant only. Never diagnoses conditions, prescribes medicine, or replaces a doctor.'}
        </span>
      </div>

      {/* Chat Messages Viewport */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
        {messages.length === 0 ? (
          <div className="max-w-xl mx-auto text-center py-6">
            <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              {language === 'hi'
                ? 'आज मैं आपकी क्या मदद कर सकता हूँ?'
                : 'How can I help with general health guidance today?'}
            </h3>
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
              {mode === 'demo'
                ? 'Demo Mode uses curated educational health responses without requiring an external API key.'
                : settings?.geminiConfigured
                ? 'Real AI Mode connects securely via the server API.'
                : 'Real AI Mode requires GEMINI_API_KEY configured on the server; Demo Mode works anytime.'}
            </p>
            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-left">
              {SAMPLE_PROMPTS[language].map((promptText) => (
                <button
                  key={promptText}
                  type="button"
                  onClick={() => handleSend(promptText)}
                  className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#081226] hover:border-sky-500/60 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                >
                  {promptText}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  msg.sender === 'user'
                    ? 'bg-sky-600 text-white'
                    : 'bg-slate-100 dark:bg-[#081226] border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100'
                }`}
              >
                <p className="whitespace-pre-line">{msg.text}</p>
                <div
                  className={`mt-2 flex items-center justify-between gap-4 text-[11px] ${
                    msg.sender === 'user'
                      ? 'text-sky-100'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  <span>
                    {msg.mode === 'ai' ? 'Gemini AI' : 'Demo Knowledge'} ·{' '}
                    {new Date(msg.timestamp).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>

                  {msg.sender === 'assistant' &&
                    (settings?.enableVoiceFeatures ?? true) && (
                      <button
                        type="button"
                        onClick={() => toggleSpeak(msg)}
                        className="inline-flex items-center gap-1 text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
                      >
                        {speakingId === msg.id ? (
                          <>
                            <VolumeX className="w-3.5 h-3.5" />
                            <span>{t(language, 'chatStop')}</span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="w-3.5 h-3.5" />
                            <span>{t(language, 'chatListen')}</span>
                          </>
                        )}
                      </button>
                    )}
                </div>
              </div>
            </div>
          ))
        )}

        {loading && (
          <div className="flex justify-start">
            <div className="px-4 py-3 rounded-2xl bg-slate-100 dark:bg-[#081226] border border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
              {language === 'hi' ? 'उत्तर तैयार किया जा रहा है...' : 'Preparing educational response...'}
            </div>
          </div>
        )}

        {error && (
          <div className="p-3 rounded-xl border border-rose-500/40 bg-rose-500/10 text-xs text-rose-700 dark:text-rose-300 flex items-center justify-between gap-3">
            <span>{error}</span>
            {mode === 'ai' && (
              <button
                type="button"
                onClick={() => {
                  setMode('demo');
                  setError(null);
                }}
                className="px-2.5 py-1 rounded-lg bg-sky-600 text-white font-semibold shrink-0 cursor-pointer"
              >
                Switch to Demo Mode
              </button>
            )}
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="p-3 sm:p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#081226] flex items-center gap-2"
      >
        {(settings?.enableVoiceFeatures ?? true) && (
          <button
            type="button"
            onClick={toggleVoiceInput}
            aria-label={t(language, 'chatVoiceInput')}
            className={`min-h-[44px] min-w-[44px] rounded-xl border flex items-center justify-center cursor-pointer transition-colors ${
              listening
                ? 'bg-rose-600 border-rose-500 text-white'
                : 'bg-white dark:bg-[#0D1B35] border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-sky-500'
            }`}
          >
            {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>
        )}

        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={t(language, 'chatPlaceholder')}
          className="flex-1 min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1B35] text-sm focus:outline-none focus:border-sky-500"
        />

        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="min-h-[44px] px-4 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
        >
          <Send className="w-4 h-4" />
          <span className="hidden sm:inline">{t(language, 'send')}</span>
        </button>
      </form>
    </div>
  );
};
