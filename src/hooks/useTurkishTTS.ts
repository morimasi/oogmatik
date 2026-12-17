import { useCallback, useEffect, useState } from 'react';

interface UseTurkishTTSReturn {
  isSpeaking: boolean;
  isSupported: boolean;
  speak: (text: string, rate?: number) => void;
  stop: () => void;
}

/**
 * Türkçe (tr-TR) Web Speech API sesli okuma hook'u.
 * Disleksi ve DEHB desteği için ayarlanabilir okuma hızı (varsayılan 0.92x) sunar.
 */
export const useTurkishTTS = (): UseTurkishTTSReturn => {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);

  const isSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  useEffect(() => {
    if (!isSupported) return;

    const loadVoices = () => {
      setVoices(window.speechSynthesis.getVoices());
    };

    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;

    return () => {
      window.speechSynthesis.onvoiceschanged = null;
      window.speechSynthesis.cancel();
    };
  }, [isSupported]);

  const stop = useCallback(() => {
    if (!isSupported) return;
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
  }, [isSupported]);

  const speak = useCallback(
    (text: string, rate = 0.92) => {
      if (!isSupported || !text.trim()) return;

      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'tr-TR';
      utterance.rate = Math.min(1.5, Math.max(0.6, rate));

      const trVoice = voices.find((v) => v.lang.toLowerCase().startsWith('tr'));
      if (trVoice) {
        utterance.voice = trVoice;
      }

      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);

      window.speechSynthesis.speak(utterance);
    },
    [isSupported, voices]
  );

  return { isSpeaking, isSupported, speak, stop };
};
