

import { useState, useCallback, useEffect, useRef } from 'react';
import { 
  ELEVENLABS_API_BASE_URL, 
  ELEVENLABS_DEFAULT_VOICE_ID, 
  ELEVENLABS_MODEL_ID,
  DEV_ONLY_ELEVENLABS_API_KEY,
  BROWSER_TTS_RATE
} from '../constants';

interface TextToSpeechHook {
  isSpeaking: boolean; 
  speak: (text: string) => void; 
  cancel: () => void; 
  browserSupportsSpeechSynthesis: boolean;
  error: string | null;
}

export const useTextToSpeech = (): TextToSpeechHook => {
  const [isActuallySpeaking, setIsActuallySpeaking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const browserSupportsSpeechSynthesis = typeof window !== 'undefined' && 'speechSynthesis' in window;

  const audioElementRef = useRef<HTMLAudioElement | null>(null);
  const mediaSourceRef = useRef<MediaSource | null>(null);
  const sourceBufferRef = useRef<SourceBuffer | null>(null);
  const streamReaderRef = useRef<ReadableStreamDefaultReader<Uint8Array> | null>(null);
  const audioQueueRef = useRef<Uint8Array[]>([]);
  
  const networkStreamCompleteRef = useRef(false); // True when fetch stream is done
  const allDataQueuedRef = useRef(false); // True when all data from network is in audioQueueRef
  const hasPlayedSuccessfullyRef = useRef(false); // True if play() has been called and resolved for current stream

  const elevenLabsApiKey = DEV_ONLY_ELEVENLABS_API_KEY; 

  const [speechQueue, setSpeechQueue] = useState<string[]>([]);
  const currentUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  useEffect(() => {
    if (elevenLabsApiKey === "YOUR_ELEVENLABS_API_KEY_HERE") {
        console.warn("ElevenLabs API Key is a placeholder in constants.ts. ElevenLabs TTS will not function. Falling back to browser TTS.");
    }
  }, [elevenLabsApiKey]);

  const cleanupElevenLabsResources = useCallback((cancelReader = true) => {
    // 1. Cancel ongoing stream reader
    if (cancelReader && streamReaderRef.current) {
      streamReaderRef.current.cancel().catch(e => console.warn("Error cancelling stream reader:", e));
    }
    streamReaderRef.current = null;

    // 2. Pause and reset audio element
    if (audioElementRef.current) {
      audioElementRef.current.pause();
      if (audioElementRef.current.src && audioElementRef.current.src.startsWith('blob:')) {
        URL.revokeObjectURL(audioElementRef.current.src);
      }
      // Remove the src attribute to detach the current source.
      audioElementRef.current.removeAttribute('src');
      // Call load() *after* removing the src attribute to reset the element's state.
      // This tells the browser to release the old source and wait for a new one.
      audioElementRef.current.load();
    }

    // 3. Clean up MediaSource and SourceBuffer
    if (sourceBufferRef.current) {
      // Remove event listeners
      // Note: Actual removal needs the handler function reference. This is simplified.
      // In a real app, store handlers and remove them or use AbortController.
      try {
        if (sourceBufferRef.current.onupdateend) sourceBufferRef.current.onupdateend = null;
        if (sourceBufferRef.current.onerror) sourceBufferRef.current.onerror = null;
        if (sourceBufferRef.current.onabort) sourceBufferRef.current.onabort = null;
      
        if (!sourceBufferRef.current.updating) {
          sourceBufferRef.current.abort();
        }
      } catch (e) { /* console.warn("Error during sourceBufferRef cleanup (abort/listeners):", e); */ }
    }
    
    if (mediaSourceRef.current) {
      if (mediaSourceRef.current.readyState === 'open') {
        try {
          // Attempt to remove all source buffers
          Array.from(mediaSourceRef.current.sourceBuffers).forEach(sb => {
            if (!sb.updating) { try { sb.abort(); } catch(e) {/*ignore*/} }
            try { mediaSourceRef.current?.removeSourceBuffer(sb); } catch(e) {/*ignore*/}
          });

          // Only call endOfStream if there are no source buffers and it's still open
          // This is a "best effort" if we're cleaning due to an error.
          if (mediaSourceRef.current.sourceBuffers.length === 0) {
            mediaSourceRef.current.endOfStream();
          }
        } catch (e) {
         /* console.warn("Error during MediaSource cleanup (removeSourceBuffer/endOfStream):", e); */
        }
      }
    }
    
    mediaSourceRef.current = null;
    sourceBufferRef.current = null;
    
    // 4. Reset queues and flags
    audioQueueRef.current = [];
    networkStreamCompleteRef.current = false;
    allDataQueuedRef.current = false;
    hasPlayedSuccessfullyRef.current = false;
  }, []);


  const appendNextAudioChunk = useCallback(() => {
    if (sourceBufferRef.current && !sourceBufferRef.current.updating && audioQueueRef.current.length > 0) {
      const chunkToAppend = audioQueueRef.current.shift();
      if (chunkToAppend) {
        try {
          sourceBufferRef.current.appendBuffer(chunkToAppend);
          if (audioElementRef.current && audioElementRef.current.paused && !hasPlayedSuccessfullyRef.current) {
            audioElementRef.current.play()
              .then(() => { hasPlayedSuccessfullyRef.current = true; })
              .catch(e => console.warn("Audio play() after appendBuffer failed:", e));
          }
        } catch (e) {
          console.error("Error appending buffer:", e);
          setError(`Error processing audio stream: ${(e as Error).message}`);
          setIsActuallySpeaking(false);
          cleanupElevenLabsResources(true);
        }
      }
    } else if (
      networkStreamCompleteRef.current &&
      allDataQueuedRef.current &&
      audioQueueRef.current.length === 0 &&
      sourceBufferRef.current && !sourceBufferRef.current.updating &&
      mediaSourceRef.current && mediaSourceRef.current.readyState === 'open'
    ) {
      try {
        mediaSourceRef.current.endOfStream();
      } catch (eosErr) { console.warn("Error calling endOfStream in appendNext:", eosErr); }
    }
  }, [cleanupElevenLabsResources]);

  const speakWithElevenLabsInternal = useCallback(async (text: string) => {
    cleanupElevenLabsResources(true); // Ensure a clean slate

    if (!elevenLabsApiKey || elevenLabsApiKey === "YOUR_ELEVENLABS_API_KEY_HERE" || !audioElementRef.current) {
      setError(elevenLabsApiKey === "YOUR_ELEVENLABS_API_KEY_HERE" ? "ElevenLabs API key is placeholder. Using browser TTS." : "ElevenLabs not configured or audio element not ready. Using browser TTS.");
      setIsActuallySpeaking(false); 
      setSpeechQueue(prev => [text, ...prev.slice(1)]); 
      return; 
    }
    
    setIsActuallySpeaking(true);
    setError(null);

    const newMediaSource = new MediaSource();
    mediaSourceRef.current = newMediaSource; // Store the new one
    audioElementRef.current.src = URL.createObjectURL(newMediaSource);
    // DO NOT call audioElementRef.current.load() here for MediaSource
    
    newMediaSource.addEventListener('sourceopen', async () => {
      // Stale check: if mediaSourceRef has changed since this listener was added, abort.
      if (newMediaSource !== mediaSourceRef.current || !mediaSourceRef.current) {
        console.warn("MediaSource instance mismatch in sourceopen - possibly due to rapid cancellation/restart. Aborting setup.");
        if (newMediaSource.readyState === 'open') {
          try { newMediaSource.endOfStream(); } catch(e) {}
        }
        return;
      }

      try {
        const mimeCodec = 'audio/mpeg'; 
        if (!MediaSource.isTypeSupported(mimeCodec)) {
            throw new Error(`Codec ${mimeCodec} not supported.`);
        }
        
        const newSourceBuffer = newMediaSource.addSourceBuffer(mimeCodec);
        sourceBufferRef.current = newSourceBuffer; // Store the new one

        newSourceBuffer.onupdateend = () => appendNextAudioChunk();
        newSourceBuffer.onerror = (ev) => {
          console.error('SourceBuffer error:', ev);
          setError('A SourceBuffer error occurred.');
          setIsActuallySpeaking(false);
          cleanupElevenLabsResources(true);
        };
        newSourceBuffer.onabort = (ev) => {
          console.warn('SourceBuffer aborted:', ev);
          setIsActuallySpeaking(false);
          cleanupElevenLabsResources(true);
        };
        
        const response = await fetch(`${ELEVENLABS_API_BASE_URL}/text-to-speech/${ELEVENLABS_DEFAULT_VOICE_ID}/stream?optimize_streaming_latency=2&output_format=mp3_44100_128`, {
          method: 'POST',
          headers: { 'Accept': 'audio/mpeg', 'Content-Type': 'application/json', 'xi-api-key': elevenLabsApiKey },
          body: JSON.stringify({
            text: text, model_id: ELEVENLABS_MODEL_ID,
            voice_settings: { stability: 0.5, similarity_boost: 0.75, style: 0.7, use_speaker_boost: true },
          }),
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({ detail: "Unknown ElevenLabs error" }));
          throw new Error(`ElevenLabs API Error: ${response.status} - ${errorData.detail?.message || JSON.stringify(errorData.detail) || "Failed to fetch stream."}`);
        }
        if (!response.body) throw new Error("ReadableStream not available from ElevenLabs.");
        
        streamReaderRef.current = response.body.getReader();
        
        const pump = async () => {
          if (!streamReaderRef.current) return; // Stream might have been cancelled
          try {
            const { done, value } = await streamReaderRef.current.read();
            if (value) audioQueueRef.current.push(value);
            
            if (done) {
              networkStreamCompleteRef.current = true;
              allDataQueuedRef.current = true; // All data from network is now in our queue or processed
            }
            appendNextAudioChunk(); // Process newly added data or check for end of stream

            if (!done) {
              pump(); 
            } else {
                 // Safety timeout for stuck 'isActuallySpeaking' state after stream is done
                setTimeout(() => {
                    if (audioElementRef.current && audioElementRef.current.paused && isActuallySpeaking) {
                        console.warn("TTS onended fallback (after stream done): Resetting isActuallySpeaking state.");
                        setIsActuallySpeaking(false);
                        cleanupElevenLabsResources(false); // Clean up, stream ended naturally
                    }
                }, 1000); // Check 1 second after network stream completion
            }
          } catch (err: any) {
            if (err.name !== 'AbortError') { // Don't setError if it was a manual cancellation
                setError(`ElevenLabs stream read error: ${err.message}`);
            }
            setIsActuallySpeaking(false);
            cleanupElevenLabsResources(true); // Cleanup with cancel on read error
          }
        };
        pump();

      } catch (err: any) {
        setError(`ElevenLabs setup failed: ${err.message}. Using browser TTS if available.`);
        setIsActuallySpeaking(false);
        cleanupElevenLabsResources(false); // No stream to cancel, just cleanup MS/SB
        setSpeechQueue(prev => [text, ...prev.slice(1)]); // Re-queue for browser TTS
      }
    }, { once: true }); 

  }, [elevenLabsApiKey, cleanupElevenLabsResources, appendNextAudioChunk]);

  useEffect(() => {
    // Initial audio element setup
    if (!audioElementRef.current) {
      audioElementRef.current = new Audio();
      audioElementRef.current.onended = () => {
        setIsActuallySpeaking(false);
        cleanupElevenLabsResources(false); // Stream ended naturally, don't cancel reader if it was already done
      };
      audioElementRef.current.onerror = (e) => {
        const audioError = audioElementRef.current?.error;
        let detail = "Unknown audio element error.";
        if (audioError) {
          detail = `Code: ${audioError.code}, Message: ${audioError.message || 'N/A'}`;
        }
        console.error("Audio Element Error Event:", e, "Parsed Details:", detail);
        setError(`Audio playback error: ${detail}`);
        setIsActuallySpeaking(false);
        cleanupElevenLabsResources(true); 
      };
    }
    // Cleanup on unmount
    return () => {
      cleanupElevenLabsResources(true); 
      if (browserSupportsSpeechSynthesis && window.speechSynthesis.speaking) {
        window.speechSynthesis.cancel();
      }
      setSpeechQueue([]); 
    };
  }, [browserSupportsSpeechSynthesis, cleanupElevenLabsResources]); 

  const speakWithBrowserInternal = useCallback((text: string) => {
    if (!browserSupportsSpeechSynthesis) {
      setError("Speech synthesis not supported."); setIsActuallySpeaking(false); return;
    }
    if (window.speechSynthesis.speaking) window.speechSynthesis.cancel(); 
    
    currentUtteranceRef.current = new SpeechSynthesisUtterance(text);
    currentUtteranceRef.current.lang = 'en-IN'; 
    currentUtteranceRef.current.rate = BROWSER_TTS_RATE;
    currentUtteranceRef.current.onstart = () => { setIsActuallySpeaking(true); setError(null); };
    currentUtteranceRef.current.onend = () => { setIsActuallySpeaking(false); currentUtteranceRef.current = null; };
    currentUtteranceRef.current.onerror = (event) => { setError(`Browser TTS error: ${event.error}`); setIsActuallySpeaking(false); currentUtteranceRef.current = null; };
    window.speechSynthesis.speak(currentUtteranceRef.current);
  }, [browserSupportsSpeechSynthesis]);

  useEffect(() => {
    // Process speech queue
    if (!isActuallySpeaking && speechQueue.length > 0) {
      const textToSpeak = speechQueue[0];
      setSpeechQueue(prev => prev.slice(1)); 
      
      if (elevenLabsApiKey && elevenLabsApiKey !== "YOUR_ELEVENLABS_API_KEY_HERE") {
        speakWithElevenLabsInternal(textToSpeak);
      } else {
        speakWithBrowserInternal(textToSpeak);
      }
    }
  }, [speechQueue, isActuallySpeaking, elevenLabsApiKey, speakWithElevenLabsInternal, speakWithBrowserInternal]);

  const speak = useCallback((text: string) => {
    if (text.trim()) setSpeechQueue(prev => [...prev, text.trim()]);
  }, []);

  const cancel = useCallback(() => {
    setSpeechQueue([]); 
    if (isActuallySpeaking) {
        if (elevenLabsApiKey && elevenLabsApiKey !== "YOUR_ELEVENLABS_API_KEY_HERE") { 
            cleanupElevenLabsResources(true); 
        } else if (browserSupportsSpeechSynthesis) {
            window.speechSynthesis.cancel();
            if(currentUtteranceRef.current) currentUtteranceRef.current = null;
        }
        setIsActuallySpeaking(false); 
    }
  }, [elevenLabsApiKey, isActuallySpeaking, browserSupportsSpeechSynthesis, cleanupElevenLabsResources]);

  const publicIsSpeaking = isActuallySpeaking || speechQueue.length > 0;

  return { isSpeaking: publicIsSpeaking, speak, cancel, browserSupportsSpeechSynthesis, error };
};
