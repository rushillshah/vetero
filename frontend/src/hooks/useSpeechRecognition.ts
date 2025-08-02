import { useState, useEffect, useCallback } from 'react';

// Define interfaces for Web Speech API types
// These are based on the standard Web Speech API
interface SpeechRecognitionAlternative {
  readonly transcript: string;
  readonly confidence: number;
}

interface SpeechRecognitionResult {
  readonly isFinal: boolean;
  readonly length: number;
  item(index: number): SpeechRecognitionAlternative;
  [index: number]: SpeechRecognitionAlternative;
}

interface SpeechRecognitionResultList {
  readonly length: number;
  item(index: number): SpeechRecognitionResult;
  [index: number]: SpeechRecognitionResult;
}

interface SpeechRecognitionEvent extends Event {
  readonly resultIndex: number;
  readonly results: SpeechRecognitionResultList;
}

// Based on MDN: https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognitionErrorEvent/error
type SpeechRecognitionErrorCode =
  | "no-speech"
  | "aborted"
  | "audio-capture"
  | "network"
  | "not-allowed"
  | "service-not-allowed"
  | "bad-grammar"
  | "language-not-supported";

interface SpeechRecognitionErrorEvent extends Event {
  readonly error: SpeechRecognitionErrorCode;
  readonly message: string;
}

interface SpeechRecognitionStatic {
  new (): SpeechRecognition;
}

interface SpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  grammars: any; // Using any for SpeechGrammarList for simplicity, can be typed further
  maxAlternatives: number;
  
  onaudiostart: ((this: SpeechRecognition, ev: Event) => any) | null;
  onaudioend: ((this: SpeechRecognition, ev: Event) => any) | null;
  onend: ((this: SpeechRecognition, ev: Event) => any) | null;
  onerror: ((this: SpeechRecognition, ev: SpeechRecognitionErrorEvent) => any) | null;
  onnomatch: ((this: SpeechRecognition, ev: SpeechRecognitionEvent) => any) | null;
  onresult: ((this: SpeechRecognition, ev: SpeechRecognitionEvent) => any) | null;
  onsoundstart: ((this: SpeechRecognition, ev: Event) => any) | null;
  onsoundend: ((this: SpeechRecognition, ev: Event) => any) | null;
  onspeechstart: ((this: SpeechRecognition, ev: Event) => any) | null;
  onspeechend: ((this: SpeechRecognition, ev: Event) => any) | null;
  onstart: ((this: SpeechRecognition, ev: Event) => any) | null;

  abort(): void;
  start(): void;
  stop(): void;
}

// Augment the Window interface to inform TypeScript about these properties
declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionStatic;
    webkitSpeechRecognition?: SpeechRecognitionStatic;
  }
}

interface SpeechRecognitionHook {
  isListening: boolean;
  interimTranscript: string;
  finalTranscript: string;
  error: string | null;
  startListening: () => void;
  stopListening: () => void;
  resetFinalTranscript: () => void;
  browserSupportsSpeechRecognition: boolean;
}

const useSpeechRecognition = (): SpeechRecognitionHook => {
  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [finalTranscript, setFinalTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [recognition, setRecognition] = useState<SpeechRecognition | null>(null);

  const browserSupportsSpeechRecognition = typeof window !== 'undefined' && (!!window.SpeechRecognition || !!window.webkitSpeechRecognition);

  useEffect(() => {
    if (!browserSupportsSpeechRecognition) {
      setError("Speech recognition not supported in this browser.");
      return;
    }

    const SpeechRecognitionAPI = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognitionAPI) {
        setError("Speech recognition API not found.");
        return;
    }
    const recogInstance: SpeechRecognition = new SpeechRecognitionAPI();
    recogInstance.continuous = true; 
    recogInstance.interimResults = true; 
    recogInstance.lang = 'en-IN'; // Reverted to en-IN

    recogInstance.onstart = () => {
      setIsListening(true);
    };

    recogInstance.onresult = (event: SpeechRecognitionEvent) => {
      let currentInterim = '';
      let newlyFinalized = '';
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        const resultItem = event.results[i];
        if (resultItem.isFinal) {
          newlyFinalized += resultItem[0].transcript;
        } else {
          currentInterim += resultItem[0].transcript;
        }
      }
      setInterimTranscript(currentInterim);
      if (newlyFinalized.trim()) {
        setFinalTranscript(newlyFinalized.trim());
      }
    };

    recogInstance.onerror = (event: SpeechRecognitionErrorEvent) => {
      setError(`Speech recognition error: ${event.error} - ${event.message}`);
      setIsListening(false); // Ensure listening stops on error
    };

    recogInstance.onend = () => {
      setIsListening(false); 
      // VoiceInteractionUI will handle restarting if needed
    };
    
    setRecognition(recogInstance);

    return () => {
      if (recogInstance) {
        recogInstance.abort(); // Use abort for immediate stop
      }
    };
  }, [browserSupportsSpeechRecognition]);

  const startListening = useCallback(() => {
    if (recognition && !isListening) {
      try {
        setFinalTranscript(''); // Clear previous final transcript
        setInterimTranscript(''); // Clear previous interim transcript
        setError(null);
        recognition.start();
        // onstart will set isListening to true
      } catch (e: any) {
         // Catch specific errors if recognition is already started, etc.
        if (e.name === 'InvalidStateError') {
            // Already listening, or in a state where start() is invalid.
            // This might happen with rapid start/stop. Can choose to ignore or log.
            console.warn("Speech recognition start() called in invalid state.");
        } else {
            setError(`Could not start recognition: ${e.message}`);
            setIsListening(false);
        }
      }
    }
  }, [recognition, isListening]);

  const stopListening = useCallback(() => {
    if (recognition && isListening) {
      try {
        recognition.stop();
        // onend will set isListening to false
      } catch (e: any) {
        setError(`Could not stop recognition: ${e.message}`);
      }
    }
  }, [recognition, isListening]);

  const resetFinalTranscript = useCallback(() => {
    setFinalTranscript('');
    setInterimTranscript(''); 
  }, []);

  return { isListening, interimTranscript, finalTranscript, error, startListening, stopListening, resetFinalTranscript, browserSupportsSpeechRecognition };
};

export default useSpeechRecognition;