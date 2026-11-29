import i18n from '@/i18n';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useSelector } from 'react-redux';

// Tarayıcının yerleşik ses tanıma (konuşma → yazı) ve ses sentezi (yazı → konuşma) özellikleri.
// Ses tanıma Chrome ve Edge'de çalışır; Firefox desteklemez.
const Recognition = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null;
const synthSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

// Düşük seviyelerde AI daha yavaş konuşur.
const RATE_BY_LEVEL = { A1: 0.8, A2: 0.88, B1: 0.95, B2: 1 };

// Sunucu sesi (Piper Cori) kadın sesi; tarayıcı sesine düşüldüğünde de kadın sesi seçilir ki konuşma partneri
// (Emma) tutarlı olsun. Tarayıcılar sesin cinsiyetini vermediği için bilinen kadın ses adlarına bakılır:
// Edge: Aria, Jenny, Ava, Emma, Michelle, Sonia, Libby · Chrome: "Google US English", "Google UK English Female"
// · Windows: Zira, Hazel, Susan · macOS/iOS: Samantha, Karen, Moira, Tessa, Serena.
const FEMALE_VOICE =
  /\b(aria|jenny|ava|emma|michelle|sonia|libby|maisie|zira|hazel|susan|samantha|karen|moira|tessa|serena|victoria|allison|female)\b|google us english/i;

function pickEnglishVoice() {
  const voices = window.speechSynthesis.getVoices().filter((v) => v.lang?.toLowerCase().startsWith('en'));
  const female = voices.filter((v) => FEMALE_VOICE.test(v.name));
  return (
    female.find((v) => v.lang === 'en-US' && /natural|online/i.test(v.name)) ||
    female.find((v) => v.lang === 'en-US') ||
    female[0] ||
    voices.find((v) => v.lang === 'en-US' && /natural|online/i.test(v.name)) ||
    voices.find((v) => v.lang === 'en-US' && /google/i.test(v.name)) ||
    voices.find((v) => v.lang === 'en-US') ||
    voices[0] ||
    null
  );
}

// Kullanıcı konuşurken anlık metni (interim) gösterir; konuşma bitince onFinal(text) çağrılır.
// Konuşma bitti sayılmadan önce beklenen sessizlik ve hiç konuşulmazsa dinlemenin açık kalacağı süre.
const SILENCE_MS = 3500;
const NO_SPEECH_MS = 10000;

export function useSpeechRecognition({ onFinal }) {
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState('');
  const [error, setError] = useState('');
  const recognitionRef = useRef(null);
  const onFinalRef = useRef(onFinal);

  useEffect(() => {
    onFinalRef.current = onFinal;
  });

  const start = useCallback(() => {
    if (!Recognition || recognitionRef.current) return;
    setError('');
    setInterim('');

    const recognition = new Recognition();
    recognition.lang = 'en-US';
    recognition.interimResults = true;
    // Kullanıcı yavaş konuşabilir, düşünürken durabilir: sürekli dinlenir; ancak SILENCE_MS boyunca yeni bir şey
    // duyulmazsa (ya da mikrofona dokununca) biter. Hiç konuşulmazsa NO_SPEECH_MS sonra kapanır.
    recognition.continuous = true;
    let finalText = '';
    let silenceTimer = null;
    const armSilence = (ms) => {
      clearTimeout(silenceTimer);
      silenceTimer = setTimeout(() => recognition.stop(), ms);
    };
    armSilence(NO_SPEECH_MS);

    recognition.onresult = (event) => {
      armSilence(SILENCE_MS);
      let interimText = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) finalText += result[0].transcript;
        else interimText += result[0].transcript;
      }
      setInterim(`${finalText} ${interimText}`.trim());
    };
    recognition.onerror = (event) => {
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setError(i18n.t('Microphone permission was denied. Allow microphone access from the lock icon in the address bar.'));
      } else if (event.error === 'no-speech') {
        setError(i18n.t('No speech was detected. Tap the microphone and speak again.'));
      } else if (event.error === 'audio-capture') {
        setError(i18n.t('No microphone was found. Make sure it is connected.'));
      } else if (event.error !== 'aborted') {
        setError(i18n.t('Speech recognition failed. Please try again.'));
      }
    };
    recognition.onend = () => {
      clearTimeout(silenceTimer);
      recognitionRef.current = null;
      setListening(false);
      setInterim('');
      const text = finalText.trim();
      if (text) onFinalRef.current?.(text);
    };

    recognitionRef.current = recognition;
    recognition.start();
    setListening(true);
  }, []);

  // Dinlemeyi bitirir; o ana kadar söylenenler gönderilir.
  const stop = useCallback(() => recognitionRef.current?.stop(), []);

  // Sayfadan çıkınca dinlemeyi hiçbir şey göndermeden iptal et.
  useEffect(
    () => () => {
      const recognition = recognitionRef.current;
      if (recognition) {
        recognition.onend = null;
        recognition.abort();
      }
    },
    []
  );

  return { supported: Boolean(Recognition), listening, interim, error, start, stop };
}

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Sırası gelen cümlenin sesi bu kadar sürede gelmezse tarayıcının sesiyle okunur (sunucu yavaşken sessiz kalınmasın).
// Üst üste iki kez olursa bu sayfada sunucu sesi bırakılır.
const TTS_WAIT_MS = 12000;
const USE_SERVER_VOICE = false;
const withTimeout = (promise, ms = TTS_WAIT_MS) =>
  Promise.race([promise, new Promise((_, reject) => setTimeout(() => reject(new Error('TTS zaman aşımı')), ms))]);

// AI'nın sesi: sunucudaki Piper "Cori" sesi (POST /api/ai/tts). Sunucu ses üretemezse
// (Piper kurulu değil, ağ hatası) tarayıcının kendi İngilizce sesine düşer.
export function useSpeechSynthesis(level) {
  const token = useSelector((state) => state.auth.token);
  const [speaking, setSpeaking] = useState(false);
  const audioRef = useRef(null);
  const abortRef = useRef(null);
  const requestIdRef = useRef(0);
  // Sunucu sesi (Cori) şimdilik KAPALI: Render ücretsiz planı ilk cümleden sonrakileri çok geç üretiyor. Sunucu
  // güçlenince USE_SERVER_VOICE = true yapmak yeterli (503 gelirse ya da üst üste 2 kez gecikirse yine bırakılır).
  const piperUnavailableRef = useRef(!USE_SERVER_VOICE);
  const failuresRef = useRef(0);
  const noteTtsResult = useCallback((ok) => {
    failuresRef.current = ok ? 0 : failuresRef.current + 1;
    if (failuresRef.current >= 2) piperUnavailableRef.current = true;
  }, []);
  // Akışlı okuma kuyruğu (AI cevabı gelirken cümle cümle): { items: [{ text, blob }], playing, done, controller }
  const queueRef = useRef(null);

  const stopAudio = useCallback(() => {
    requestIdRef.current += 1;
    queueRef.current?.controller.abort();
    queueRef.current = null;
    abortRef.current?.abort();
    abortRef.current = null;
    const audio = audioRef.current;
    if (audio) {
      audio.onended = null;
      audio.onerror = null;
      audio.pause();
      URL.revokeObjectURL(audio.src);
      audioRef.current = null;
    }
  }, []);

  const speakWithBrowser = useCallback(
    (text) => {
      if (!synthSupported) {
        setSpeaking(false);
        return;
      }
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      const voice = pickEnglishVoice();
      if (voice) utterance.voice = voice;
      utterance.lang = voice?.lang || 'en-US';
      utterance.rate = RATE_BY_LEVEL[level] ?? 0.95;
      utterance.onstart = () => setSpeaking(true);
      utterance.onend = () => setSpeaking(false);
      utterance.onerror = () => setSpeaking(false);
      window.speechSynthesis.speak(utterance);
    },
    [level]
  );

  const speak = useCallback(
    async (text) => {
      if (!text) return;
      stopAudio();
      if (synthSupported) window.speechSynthesis.cancel();
      if (piperUnavailableRef.current) {
        speakWithBrowser(text);
        return;
      }

      const requestId = requestIdRef.current;
      const controller = new AbortController();
      abortRef.current = controller;
      setSpeaking(true); // ses hazırlanırken de "AI is speaking" görünsün

      try {
        const blob = await withTimeout(
          fetch(`${API_URL}/ai/tts`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
            body: JSON.stringify({ text, level }),
            signal: controller.signal,
          }).then((res) => {
            if (res.status === 503) piperUnavailableRef.current = true;
            if (!res.ok) throw new Error(`TTS ${res.status}`);
            return res.blob();
          })
        );
        noteTtsResult(true);
        if (requestId !== requestIdRef.current) return; // bu arada durduruldu ya da yeni cevap geldi

        const audio = new Audio(URL.createObjectURL(blob));
        audioRef.current = audio;
        audio.onended = () => {
          URL.revokeObjectURL(audio.src);
          if (audioRef.current === audio) audioRef.current = null;
          setSpeaking(false);
        };
        audio.onerror = audio.onended;
        await audio.play();
      } catch (err) {
        if (err.name === 'AbortError' || requestId !== requestIdRef.current) return;
        noteTtsResult(false);
        speakWithBrowser(text);
      }
    },
    [level, token, stopAudio, speakWithBrowser, noteTtsResult]
  );

  // --- Akışlı okuma: AI cevabı daha bitmeden ilk cümle seslendirilir (bekleme ~5 sn → ~3 sn). ---
  // startStream() → her tamamlanan cümle için pushSentence(text) → cevap bitince endStream().
  // Sesler hemen istenir (sunucu sırayla üretir), çalma sırası korunur. Sunucu ses üretemezse o cümle
  // tarayıcının sesiyle okunur.
  const fetchTts = useCallback(
    async (text, signal) => {
      const res = await fetch(`${API_URL}/ai/tts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ text, level }),
        signal,
      });
      if (res.status === 503) piperUnavailableRef.current = true;
      if (!res.ok) throw new Error(`TTS ${res.status}`);
      return res.blob();
    },
    [level, token]
  );

  const finishIfDrained = useCallback((queue) => {
    if (queueRef.current === queue && queue.done && !queue.playing && queue.items.length === 0) {
      queueRef.current = null;
      setSpeaking(false);
    }
  }, []);

  const playNext = useCallback(
    (queue) => {
      if (queueRef.current !== queue || queue.playing) return;
      const item = queue.items.shift();
      if (!item) {
        finishIfDrained(queue);
        return;
      }
      queue.playing = true;
      const done = () => {
        queue.playing = false;
        playNext(queue);
      };
      withTimeout(item.blob)
        .then((blob) => {
          if (queueRef.current !== queue) return;
          noteTtsResult(true);
          const audio = new Audio(URL.createObjectURL(blob));
          audioRef.current = audio;
          audio.onended = () => {
            URL.revokeObjectURL(audio.src);
            if (audioRef.current === audio) audioRef.current = null;
            done();
          };
          audio.onerror = audio.onended;
          return audio.play();
        })
        .catch(() => {
          if (queueRef.current !== queue) return;
          noteTtsResult(false);
          // Sunucu sesi yoksa bu cümle tarayıcının sesiyle okunur; bitince sıradaki cümleye geçilir.
          if (!synthSupported) return done();
          const utterance = new SpeechSynthesisUtterance(item.text);
          const voice = pickEnglishVoice();
          if (voice) utterance.voice = voice;
          utterance.lang = voice?.lang || 'en-US';
          utterance.rate = RATE_BY_LEVEL[level] ?? 0.95;
          utterance.onend = done;
          utterance.onerror = done;
          window.speechSynthesis.speak(utterance);
        });
    },
    [finishIfDrained, level, noteTtsResult]
  );

  const startStream = useCallback(() => {
    stopAudio();
    if (synthSupported) window.speechSynthesis.cancel();
    queueRef.current = { items: [], playing: false, done: false, controller: new AbortController() };
    setSpeaking(true);
  }, [stopAudio]);

  const pushSentence = useCallback(
    (text) => {
      const queue = queueRef.current;
      if (!queue || !text.trim()) return;
      const blob = piperUnavailableRef.current
        ? Promise.reject(new Error('Piper yok'))
        : fetchTts(text, queue.controller.signal);
      blob.catch(() => {}); // çalma sırası gelene kadar beklerken "yakalanmamış hata" uyarısı olmasın
      queue.items.push({ text, blob });
      playNext(queue);
    },
    [fetchTts, playNext]
  );

  const endStream = useCallback(() => {
    const queue = queueRef.current;
    if (!queue) return;
    queue.done = true;
    finishIfDrained(queue);
  }, [finishIfDrained]);

  const stopSpeaking = useCallback(() => {
    stopAudio();
    if (synthSupported) window.speechSynthesis.cancel();
    setSpeaking(false);
  }, [stopAudio]);

  // Sayfadan çıkınca sesi durdur.
  useEffect(() => stopAudio, [stopAudio]);

  // Bazı tarayıcılar ses listesini geç yükler; olayı dinlemek yüklemeyi tetikler.
  useEffect(() => {
    if (!synthSupported) return undefined;
    const load = () => window.speechSynthesis.getVoices();
    load();
    window.speechSynthesis.addEventListener('voiceschanged', load);
    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', load);
      window.speechSynthesis.cancel();
    };
  }, []);

  return { supported: true, speaking, speak, stopSpeaking, startStream, pushSentence, endStream };
}

export const speechRecognitionSupported = Boolean(Recognition);
