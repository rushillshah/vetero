

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth'; // Import useAuth
import { TrainingModule, UploadedFile, ChatMessage, AIStreamingResponsePayload, AIEvaluationMetrics, FeedbackScores, TrainingAttempt } from '../../types';
import useSpeechRecognition from '../../hooks/useSpeechRecognition';
import { useTextToSpeech } from '../../hooks/useTextToSpeech';
import { getAIResponseStream, getAISummaryEvaluation, getAIAgentOpeningStatementStream, AIResponseChunk } from '../../services/geminiService';
import * as mockDb from '../../services/mockDbService'; // Import mockDb
import Button from '../common/Button';
import LoadingSpinner from '../common/LoadingSpinner';
import { 
    SENTIMENT_LEVELS, MAX_SENTIMENT_LEVEL, DEFAULT_INITIAL_SENTIMENT_LEVEL,
    SENTIMENT_COLORS, SENTIMENT_TEXT_COLORS,
    SCORE_SUCCESSFUL_TERMINATION, SCORE_POLITENESS_MAX, SCORE_SENTIMENT_STABILITY, SCORE_UNDERSTANDING_MAX, SCORE_TOTAL_MAX, ROUTES
} from '../../constants';
import { MicrophoneIcon as MicrophoneIconSolid, PowerIcon, CheckCircleIcon, XCircleIcon, ExclamationTriangleIcon, SpeakerWaveIcon, ChatBubbleLeftRightIcon, AcademicCapIcon, UserIcon, ShieldCheckIcon, LightBulbIcon } from '@heroicons/react/24/solid';
import { InformationCircleIcon, ArrowLeftIcon, ArrowPathIcon } from '@heroicons/react/24/outline';


interface VoiceInteractionUIProps {
  trainingModule: TrainingModule;
  documentFile: UploadedFile;
}

const CHUNK_SPEAK_WORD_THRESHOLD = 7; 
const FORCED_CHUNK_MIN_WORDS = 10;

const SentimentBar: React.FC<{ currentLevel: number }> = ({ currentLevel }) => {
    const levelName = SENTIMENT_LEVELS[currentLevel] || 'Unknown';
    const progressPercentage = (currentLevel / MAX_SENTIMENT_LEVEL) * 100;
  
    return (
      <div className="w-full px-4 md:px-6 py-3"> {/* Increased py for more space */}
        <div className="flex justify-between text-xs text-brand-text-light mb-1.5"> {/* Changed text color */}
          <span>Sentiment: <span className={`font-semibold ${SENTIMENT_TEXT_COLORS[currentLevel] || 'text-brand-text-medium'}`}>{levelName}</span></span>
          <span>{currentLevel}/{MAX_SENTIMENT_LEVEL}</span>
        </div>
        <div className="w-full bg-slate-200 rounded-full h-2 shadow-inner overflow-hidden"> {/* Changed bg, increased height */}
          <div
            className={`h-2 rounded-full ${SENTIMENT_COLORS[currentLevel] || 'bg-slate-400'} transition-all duration-500 ease-out`}
            style={{ width: `${progressPercentage}%` }}
            role="progressbar"
            aria-valuenow={currentLevel}
            aria-valuemin={0}
            aria-valuemax={MAX_SENTIMENT_LEVEL}
            aria-label={`AI Sentiment: ${levelName}`}
          ></div>
        </div>
      </div>
    );
  };

const MicStatusIndicator: React.FC<{
  isListening: boolean;
  sttError: string | null;
  sessionEnded: boolean;
}> = ({ isListening, sttError, sessionEnded }) => {
  let iconColor = "text-slate-400"; 
  let title = "Microphone ready";

  if (sessionEnded) {
    iconColor = "text-slate-500";
    title = "Microphone off (session ended)";
  } else if (sttError) {
    iconColor = "text-red-500";
    title = `Microphone error: ${sttError}`;
  } else if (isListening) {
    iconColor = "text-brand-accent animate-pulse"; // Use main accent for listening
    title = "Microphone listening";
  }

  return (
    <div className="flex items-center" title={title}>
      <MicrophoneIconSolid className={`w-5 h-5 ${iconColor} transition-colors duration-300`} /> {/* Slightly smaller */}
    </div>
  );
};

const CentralAnimationDisplay: React.FC<{
    isTtsSpeaking: boolean;
    isListeningActive: boolean;
    isAiGenerating: boolean;
    sessionEnded: boolean;
    isEvaluating: boolean;
    exasperatedEndMessage: string | null;
    agentIsInitiating: boolean; // Covers both ringing and fetching first statement
    isRinging?: boolean; // Specific state for ringing phone
}> = ({ 
    isTtsSpeaking, isListeningActive, isAiGenerating,
    sessionEnded, isEvaluating, exasperatedEndMessage, agentIsInitiating, isRinging
}) => {
    
    if (sessionEnded && exasperatedEndMessage) {
        return <XCircleIcon className="w-20 h-20 text-brand-danger" />;
    }
    if (sessionEnded && !isEvaluating) { // Session ended positively or by user, not exasperated
        return <CheckCircleIcon className="w-20 h-20 text-brand-success" />;
    }
    if (isEvaluating) {
        return (
            <div className="text-center">
                <LoadingSpinner size="lg" color="text-brand-accent" />
                <p className="mt-3 text-brand-text-medium">Generating Feedback...</p>
            </div>
        );
    }
    if (isRinging) {
        return (
            <div className="text-center">
                 <div className="relative w-16 h-16 text-brand-accent mb-3">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-16 h-16 animate-pulse">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 0 0 2.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 0 1-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 0 0-1.091-.852H4.5A2.25 2.25 0 0 0 2.25 4.5v2.25Z" />
                    </svg>
                 </div>
                <p className="text-lg text-brand-text-medium animate-pulse">Connecting...</p>
            </div>
        );
    }
     if (agentIsInitiating) { // AI is preparing its first statement (after ringing)
         return (
            <div className="flex space-x-1.5 items-center justify-center h-16">
                {[0, 1, 2].map((i) => (
                    <div 
                        key={i} 
                        className="w-2.5 h-2.5 bg-brand-accent rounded-full"
                        style={{ animation: `pulseSimple 1.4s infinite ${i*0.25}s ease-in-out` }}
                    />
                ))}
            </div>
        );
    }

    if (isTtsSpeaking) { // AI Speaking - Speaker Icon with Pulses
        return (
            <div className="relative w-16 h-16 flex items-center justify-center">
                <SpeakerWaveIcon className="w-12 h-12 text-brand-accent z-10" />
                {[0, 1].map(i => ( // Two pulsing circles
                    <div
                        key={i}
                        className="absolute w-full h-full rounded-full bg-brand-accent/30 animate-ping-slow" // Use ping-slow for a less frantic pulse
                        style={{ animationDelay: `${i * 0.5}s`}} // Stagger animations
                    />
                ))}
            </div>
        );
    }
    if (isListeningActive) { // User Speaking - Mic Icon with Pulses
        return (
            <div className="relative w-16 h-16 flex items-center justify-center">
                <MicrophoneIconSolid className="w-12 h-12 text-brand-accent z-10" />
                 {[0, 1].map(i => (
                    <div
                        key={i}
                        className="absolute w-full h-full rounded-full bg-brand-accent/30 animate-ping-slow"
                        style={{ animationDelay: `${i * 0.5}s`}}
                    />
                ))}
            </div>
        );
    }
    if (isAiGenerating) { // AI Thinking - Pulsing Dots
        return (
            <div className="flex space-x-1.5 items-center justify-center h-16">
                {[0, 1, 2].map((i) => (
                    <div 
                        key={i} 
                        className="w-2.5 h-2.5 bg-brand-accent/70 rounded-full" 
                        style={{ animation: `pulseSimple 1.4s infinite ${i*0.25}s ease-in-out` }}
                    />
                ))}
            </div>
        );
    }

    // Idle State - Simple Line
    return (
      <div className="w-24 h-16 flex items-center justify-center">
        <div className="w-16 h-0.5 bg-brand-text-light rounded-full"></div>
      </div>
    );
};


export const VoiceInteractionUI: React.FC<VoiceInteractionUIProps> = ({ trainingModule, documentFile }) => {
  const navigate = useNavigate();
  const { currentUser } = useAuth(); 
  const [messages, setMessages] = useState<ChatMessage[]>([]); 
  const [isAiGenerating, setIsAiGenerating] = useState(false); 
  const [currentSentimentLevel, setCurrentSentimentLevel] = useState<number>(trainingModule.initialSentimentLevel ?? DEFAULT_INITIAL_SENTIMENT_LEVEL);
  
  const [sessionEnded, setSessionEnded] = useState(false);
  const [isEvaluating, setIsEvaluating] = useState(false); 
  const [hasAgentInitiated, setHasAgentInitiated] = useState(false); 
  const [exasperatedEndMessage, setExasperatedEndMessage] = useState<string | null>(null);
  const [aiInitiatedSatisfactoryEnd, setAiInitiatedSatisfactoryEnd] = useState(false);

  const sentenceBufferForTTS = useRef(''); 
  const [userInterruptedAi, setUserInterruptedAi] = useState(false); 
  const [isProcessingUserMessage, setIsProcessingUserMessage] = useState(false); 
  const [agentPreparingInitialStatement, setAgentPreparingInitialStatement] = useState(false); 

  // Feedback states
  const [showFeedbackPage, setShowFeedbackPage] = useState(false);
  const [evaluationScores, setEvaluationScores] = useState<FeedbackScores | null>(null);
  const [aiEvaluationMetrics, setAiEvaluationMetrics] = useState<AIEvaluationMetrics | null>(null);
  const [sentimentNeverWorsened, setSentimentNeverWorsened] = useState(true);

  const phoneRingAudioRef = useRef<HTMLAudioElement | null>(null);
  const [isRinging, setIsRinging] = useState(false);


  const { 
    isListening, 
    interimTranscript,
    finalTranscript,
    startListening, 
    stopListening, 
    resetFinalTranscript,
    error: sttError,
    browserSupportsSpeechRecognition 
  } = useSpeechRecognition();
  
  const { 
    isSpeaking: isTtsSpeaking, 
    speak: ttsSpeak, 
    cancel: ttsCancel,
    error: ttsError,
  } = useTextToSpeech();

  // Initialize phone ring audio
  useEffect(() => {
    const audio = new Audio('data:audio/wav;base64,UklGRl9vT19XQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YU'); // Placeholder beep
    audio.loop = true;
    phoneRingAudioRef.current = audio;

    return () => { 
      if (phoneRingAudioRef.current) {
        phoneRingAudioRef.current.pause();
        phoneRingAudioRef.current.removeAttribute('src');
        phoneRingAudioRef.current.load();
      }
    };
  }, []);

  const handleSentimentUpdate = useCallback((newLevel: number) => {
    setCurrentSentimentLevel(prevLevel => {
      const clampedLevel = Math.max(0, Math.min(newLevel, MAX_SENTIMENT_LEVEL));
      if (clampedLevel > prevLevel && prevLevel < MAX_SENTIMENT_LEVEL) { 
        setSentimentNeverWorsened(false);
      }
      return clampedLevel;
    });
  }, []);


  const processAndFlushSpeechBuffer = useCallback(() => {
    let madeProgress = true;
    while(madeProgress) {
        madeProgress = false;
        const buffer = sentenceBufferForTTS.current;
        if (!buffer.trim()) return;

        let speakEndIndex = -1;
        let foundTerminator = false;

        for (let i = 0; i < buffer.length; i++) {
            if (['.', '!', '?'].includes(buffer[i])) {
                speakEndIndex = i + 1;
                foundTerminator = true;
                break;
            }
        }
        if (!foundTerminator) {
            for (let i = 0; i < buffer.length; i++) {
                if (buffer[i] === ',') {
                    const segmentBeforeComma = buffer.substring(0, i + 1);
                    const wordsInSegment = segmentBeforeComma.split(/\s+/).filter(Boolean).length;
                    if (wordsInSegment >= CHUNK_SPEAK_WORD_THRESHOLD) {
                        speakEndIndex = i + 1;
                        break;
                    }
                }
            }
        }
        if (speakEndIndex === -1) {
            const words = buffer.split(/\s+/).filter(Boolean);
            if (words.length >= FORCED_CHUNK_MIN_WORDS) {
                let charCountForThresholdWords = 0;
                for(let i=0; i < Math.min(words.length, CHUNK_SPEAK_WORD_THRESHOLD); i++) {
                    charCountForThresholdWords += words[i].length + (i < words.length -1 ? 1 : 0); 
                }
                speakEndIndex = charCountForThresholdWords;
                 if (speakEndIndex < buffer.length && buffer[speakEndIndex] !== ' ') {
                    let tempEndIndex = speakEndIndex;
                    while(tempEndIndex < buffer.length && buffer[tempEndIndex] !== ' ') {
                        tempEndIndex++;
                    }
                    if (buffer[tempEndIndex] === ' ') speakEndIndex = tempEndIndex + 1;
                 }
            }
        }

        if (speakEndIndex !== -1 && speakEndIndex <= buffer.length) {
            const segmentToSpeak = buffer.substring(0, speakEndIndex).trim();
            if (segmentToSpeak) {
                ttsSpeak(segmentToSpeak);
                sentenceBufferForTTS.current = buffer.substring(speakEndIndex);
                madeProgress = true;
            } else { 
                sentenceBufferForTTS.current = buffer.substring(speakEndIndex);
                madeProgress = true; 
            }
        }
    }
  }, [ttsSpeak]);

  const handleEndOfAiSpeechStream = useCallback(() => {
    if (sentenceBufferForTTS.current.trim()) {
        ttsSpeak(sentenceBufferForTTS.current.trim());
        sentenceBufferForTTS.current = '';
    }
  }, [ttsSpeak]);
  
  const handleEndSessionAndEvaluate = useCallback(async () => {
    if (isEvaluating || showFeedbackPage) return;

    setSessionEnded(true); 
    if (isListening) stopListening();
    if (isTtsSpeaking) ttsCancel(); 
    sentenceBufferForTTS.current = '';
    setIsProcessingUserMessage(true); 
    setUserInterruptedAi(false); 
    
    if (isRinging && phoneRingAudioRef.current) {
      phoneRingAudioRef.current.pause();
      phoneRingAudioRef.current.currentTime = 0;
      setIsRinging(false);
    }
    
    // Create a snapshot of messages for this evaluation run
    const messagesForThisEvaluation = [...messagesRef.current]; 

    // Default/minimal metrics for exasperated end if AI eval hasn't happened yet
    if (exasperatedEndMessage && !aiEvaluationMetrics) { 
        const tempMetrics: AIEvaluationMetrics = {
            politenessRating: 1, politenessJustification: "Interaction ended due to AI reaching exasperation.",
            understandingRating: 1, understandingJustification: "Interaction ended before full assessment of understanding was possible.",
            aiWouldHaveConsideredSatisfactoryEnd: false,
            overallSummary: `Session ended by AI due to exasperation: "${exasperatedEndMessage}"`,
        };
        setAiEvaluationMetrics(tempMetrics);
        const tempScores: FeedbackScores = { successfulTermination: 0, politeness: 0, sentimentStability: 0, understanding: 0, totalScore: 0 };
        setEvaluationScores(tempScores);
        
        if (currentUser && trainingModule) {
            const finalMessagesForAttempt = [...messagesForThisEvaluation];
            if (!finalMessagesForAttempt.find(m => m.sender === 'system' && m.text.includes(exasperatedEndMessage))) {
                finalMessagesForAttempt.push({ id: Date.now().toString(), sender: 'system', text: `Session ended by AI: "${exasperatedEndMessage}"`, timestamp: Date.now() });
            }
            mockDb.addTrainingAttempt({
                id: Date.now().toString() + "_attempt", userId: currentUser.id, moduleId: trainingModule.id,
                timestamp: new Date().toISOString(), messages: finalMessagesForAttempt,
                evaluationMetrics: tempMetrics, feedbackScores: tempScores,
            });
        }
        setShowFeedbackPage(true);
        setIsProcessingUserMessage(false);
        setIsEvaluating(false);
        return;
    }
    if (aiInitiatedSatisfactoryEnd && !aiEvaluationMetrics) {
        setAiEvaluationMetrics({ 
            politenessRating: 4, politenessJustification: "AI positively concluded the session.",
            understandingRating: 4, understandingJustification: "User demonstrated sufficient understanding for AI to conclude session positively.",
            aiWouldHaveConsideredSatisfactoryEnd: true,
            overallSummary: "Session successfully concluded by AI.",
        });
    }

    setIsEvaluating(true);

    const chatHistoryForEval = [...messagesForThisEvaluation]; 
    if (exasperatedEndMessage) { 
        const lastMsg = chatHistoryForEval[chatHistoryForEval.length -1];
        if(!(lastMsg?.sender === 'system' && lastMsg?.text.includes(exasperatedEndMessage))) {
            chatHistoryForEval.push({ id: Date.now().toString(), sender: 'system', text: `Session ended by AI: "${exasperatedEndMessage}"`, timestamp: Date.now() });
        }
    }


    const evalResult = await getAISummaryEvaluation(trainingModule, chatHistoryForEval);
    let metrics: AIEvaluationMetrics;

    if (evalResult.error || !evalResult.data) {
        console.error("Evaluation Error from Gemini:", evalResult.error, "Raw Text:", evalResult.text);
        metrics = { 
            politenessRating: 0, politenessJustification: "Could not retrieve AI politeness assessment.",
            understandingRating: 0, understandingJustification: "Could not retrieve AI understanding assessment.",
            aiWouldHaveConsideredSatisfactoryEnd: false,
            overallSummary: `Error generating evaluation: ${evalResult.error || "AI returned no data."}`
        };
        if(!isTtsSpeaking) ttsSpeak("There was an error generating your evaluation summary.");
    } else {
        metrics = evalResult.data as AIEvaluationMetrics;
    }
    setAiEvaluationMetrics(metrics);

    // Calculate Scores
    let successfulTerminationScore = 0;
    if (aiInitiatedSatisfactoryEnd) {
        successfulTerminationScore = SCORE_SUCCESSFUL_TERMINATION;
    } else if (metrics.aiWouldHaveConsideredSatisfactoryEnd) {
        successfulTerminationScore = SCORE_SUCCESSFUL_TERMINATION * 0.5; 
    } else if (exasperatedEndMessage) {
        successfulTerminationScore = 0; 
    }

    const politenessScore = Math.round(((metrics.politenessRating || 0) / 5) * SCORE_POLITENESS_MAX);
    
    const userMessagesCount = chatHistoryForEval.filter(m => m.sender === 'user').length;
    const aiMessagesCount = chatHistoryForEval.filter(m => m.sender === 'ai').length;
    const isVeryShortInteraction = userMessagesCount < 2 || aiMessagesCount < 1;

    let sentimentStabilityScore = 0;
    if (!isVeryShortInteraction) { 
        sentimentStabilityScore = sentimentNeverWorsened ? SCORE_SENTIMENT_STABILITY : 0;
    }
    
    const understandingScore = Math.round(((metrics.understandingRating || 0) / 5) * SCORE_UNDERSTANDING_MAX);
    
    const totalScore = Math.round(successfulTerminationScore + politenessScore + sentimentStabilityScore + understandingScore);
    const finalScores: FeedbackScores = {
        successfulTermination: successfulTerminationScore, politeness: politenessScore,
        sentimentStability: sentimentStabilityScore, understanding: understandingScore, totalScore: totalScore
    };
    setEvaluationScores(finalScores);
    
    if (currentUser && trainingModule) {
      mockDb.addTrainingAttempt({
        id: Date.now().toString() + "_attempt",
        userId: currentUser.id,
        moduleId: trainingModule.id,
        timestamp: new Date().toISOString(),
        messages: chatHistoryForEval, 
        evaluationMetrics: metrics,
        feedbackScores: finalScores,
      });
    }
    
    setIsEvaluating(false);
    setShowFeedbackPage(true); 
    setIsProcessingUserMessage(false);

    if (metrics.overallSummary && !isTtsSpeaking) { 
        ttsSpeak(metrics.overallSummary);
    }

  }, [trainingModule, isListening, stopListening, isTtsSpeaking, ttsCancel, isEvaluating, showFeedbackPage, aiInitiatedSatisfactoryEnd, exasperatedEndMessage, sentimentNeverWorsened, aiEvaluationMetrics, isRinging, ttsSpeak, currentUser, navigate]);


  const handleGenericAIStream = useCallback(async (
    streamGenerator: () => AsyncGenerator<AIResponseChunk, void, undefined>
  ) => {
    setIsAiGenerating(true);
    
    let currentAiSpeechResponse = ""; 
    let errorOccurred = false;
    let errorMessageText = '';
    let firstChunkReceived = false;
    let latestPayload: AIStreamingResponsePayload | undefined;

    try {
      for await (const chunk of streamGenerator()) {
        firstChunkReceived = true;
        if (chunk.error) {
          errorMessageText = chunk.error;
          errorOccurred = true;
          if(!isTtsSpeaking) ttsSpeak("I encountered an issue. Please try ending and restarting the session.");
          break;
        }

        if (chunk.payload) {
          latestPayload = chunk.payload; 
          const { speech, sentimentShiftDirection, isExasperatedEnd, isSatisfactoryEnd } = chunk.payload;
          
          if (speech) {
            sentenceBufferForTTS.current += speech; 
            processAndFlushSpeechBuffer();          
            currentAiSpeechResponse += speech;      
          }

          if (sentimentShiftDirection && !isExasperatedEnd && !isSatisfactoryEnd) { 
            handleSentimentUpdate(currentSentimentLevel + (sentimentShiftDirection === 'positive' ? -1 : (sentimentShiftDirection === 'negative' ? 1 : 0)));
          }
          
          if (isExasperatedEnd && chunk.payload.speech) {
            setExasperatedEndMessage(chunk.payload.speech); 
            if (!sentenceBufferForTTS.current.includes(chunk.payload.speech)) { 
                sentenceBufferForTTS.current += chunk.payload.speech;
            }
            handleEndOfAiSpeechStream(); 
            return; 
          }
          if (isSatisfactoryEnd && chunk.payload.speech) {
            setAiInitiatedSatisfactoryEnd(true);
            if (!sentenceBufferForTTS.current.includes(chunk.payload.speech)) {
                sentenceBufferForTTS.current += chunk.payload.speech;
            }
            handleEndOfAiSpeechStream(); 
            return; 
          }
        }
        if (chunk.isFinal) {
          handleEndOfAiSpeechStream();
          break;
        }
      }
      if (!firstChunkReceived && !errorOccurred) { 
        handleEndOfAiSpeechStream(); 
      }
    } catch (e: any) {
      errorMessageText = `A critical error occurred while streaming AI response: ${e.message || "Unknown error"}`;
      errorOccurred = true;
      if(!isTtsSpeaking) ttsSpeak("A critical error occurred. Please try ending and restarting the session.");
    } finally {
        setIsAiGenerating(false); 
        if (agentPreparingInitialStatement) setAgentPreparingInitialStatement(false); 
    }

    if (errorOccurred && errorMessageText) {
      setMessages(prev => [...prev, { id: Date.now().toString(), sender: 'system', text: errorMessageText, timestamp: Date.now() }]);
    } else if (currentAiSpeechResponse.trim() && !exasperatedEndMessage && !aiInitiatedSatisfactoryEnd) { 
        setMessages(prev => [...prev, {
            id: Date.now().toString(),
            sender: 'ai',
            text: currentAiSpeechResponse.trim(), 
            aiEmotion: latestPayload?.emotion || 'neutral',
            timestamp: Date.now(),
        }]);
    }
  }, [processAndFlushSpeechBuffer, handleEndOfAiSpeechStream, ttsSpeak, handleSentimentUpdate, currentSentimentLevel, agentPreparingInitialStatement, exasperatedEndMessage, aiInitiatedSatisfactoryEnd, isTtsSpeaking]); 

  const getDocumentContentForAI = useCallback(() => {
    let content = '';
    if (documentFile.mimeType.startsWith('text/') || 
        documentFile.mimeType === 'application/pdf' || 
        documentFile.mimeType.includes('wordprocessingml.document')) {
        if (documentFile.content && !documentFile.content.startsWith('data:')) {
            content = documentFile.content;
        } else {
            content = `[The document "${documentFile.name}" (${documentFile.mimeType}) could not be converted to fully readable text for this simulation.]`;
        }
    } else if (documentFile.mimeType.startsWith('image/')) {
        content = `[The associated document is an image named "${documentFile.name}". You cannot see images.]`;
    } else {
        content = `[The document "${documentFile.name}" is of an unsupported type (${documentFile.mimeType}).]`;
    }
    return content;
  }, [documentFile]);

  const handleAgentInitiatedStart = useCallback(async () => {
    if (sessionEnded || isProcessingUserMessage || hasAgentInitiated || agentPreparingInitialStatement) return;
    
    if (trainingModule.agentInitiatesConversation) {
        setAgentPreparingInitialStatement(true); 
        if (phoneRingAudioRef.current) {
            setIsRinging(true);
            phoneRingAudioRef.current.play().catch(e => console.warn("Ringtone play error:", e));
            
            setTimeout(async () => {
                if (phoneRingAudioRef.current) {
                    phoneRingAudioRef.current.pause();
                    phoneRingAudioRef.current.currentTime = 0;
                }
                setIsRinging(false);
                if (sessionEnded) return; 

                sentenceBufferForTTS.current = ''; 
                const documentContentForAI = getDocumentContentForAI();
                try {
                    await handleGenericAIStream(() => getAIAgentOpeningStatementStream(documentContentForAI, trainingModule, currentSentimentLevel));
                } catch (e: any) {
                    if(!isTtsSpeaking) ttsSpeak("I encountered an issue starting our conversation.");
                    setMessages(prev => [...prev, { id: Date.now().toString(), sender: 'system', text: `Error during agent initiation: ${e.message}`, timestamp: Date.now() }]);
                } finally {
                    setHasAgentInitiated(true); 
                    setAgentPreparingInitialStatement(false); 
                }
            }, 4500); 
        } else { 
            sentenceBufferForTTS.current = ''; 
            const documentContentForAI = getDocumentContentForAI();
            try {
                await handleGenericAIStream(() => getAIAgentOpeningStatementStream(documentContentForAI, trainingModule, currentSentimentLevel));
            } catch (e: any) {
                if(!isTtsSpeaking) ttsSpeak("I encountered an issue starting our conversation.");
                setMessages(prev => [...prev, { id: Date.now().toString(), sender: 'system', text: `Error during agent initiation: ${e.message}`, timestamp: Date.now() }]);
            } finally {
                setHasAgentInitiated(true); 
                setAgentPreparingInitialStatement(false);
            }
        }
    }
  }, [getDocumentContentForAI, trainingModule, sessionEnded, handleGenericAIStream, hasAgentInitiated, currentSentimentLevel, ttsSpeak, isProcessingUserMessage, agentPreparingInitialStatement, isTtsSpeaking]);


  useEffect(() => {
    if (trainingModule.agentInitiatesConversation && !hasAgentInitiated && !sessionEnded && !isProcessingUserMessage && !isRinging && !agentPreparingInitialStatement) {
      handleAgentInitiatedStart();
    }
  }, [trainingModule.agentInitiatesConversation, hasAgentInitiated, sessionEnded, isProcessingUserMessage, isRinging, agentPreparingInitialStatement, handleAgentInitiatedStart]);

  const handleUserMessage = useCallback(async (text: string, wasInterruption: boolean = false) => {
    if (!text.trim() || isProcessingUserMessage || sessionEnded || agentPreparingInitialStatement || isRinging) return;
    
    if(trainingModule.agentInitiatesConversation && !hasAgentInitiated) return;
    
    setIsProcessingUserMessage(true);
    sentenceBufferForTTS.current = ''; 

    const userMessageTextForAI = wasInterruption 
      ? `(You were speaking, but I interrupted. My thought was:) ${text.trim()}` 
      : text.trim();
    
    setMessages(prev => [...prev, {
      id: Date.now().toString(),
      sender: 'user',
      text: text.trim(), 
      timestamp: Date.now(),
    }]);
    
    if(isListening) stopListening();

    const documentContentForAI = getDocumentContentForAI();
    
    const currentConversationHistory = messagesRef.current; 

    try {
        await handleGenericAIStream(() => getAIResponseStream(
            documentContentForAI,
            trainingModule,
            currentConversationHistory, 
            userMessageTextForAI,
            currentSentimentLevel 
        ));
    } catch (e: any) {
        if(!isTtsSpeaking) ttsSpeak("I had trouble processing that.");
        setMessages(prev => [...prev, { id: Date.now().toString(), sender: 'system', text: `Error processing user message: ${e.message}`, timestamp: Date.now() }]);
    } finally {
        setIsProcessingUserMessage(false);
        if (wasInterruption) {
          setUserInterruptedAi(false); 
        }
    }
  }, [getDocumentContentForAI, trainingModule, isListening, stopListening, sessionEnded, handleGenericAIStream, hasAgentInitiated, currentSentimentLevel, ttsSpeak, isProcessingUserMessage, agentPreparingInitialStatement, isRinging, isTtsSpeaking]);
  
  const messagesRef = useRef(messages);
  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);


  useEffect(() => {
    if (isTtsSpeaking && interimTranscript.trim() && !userInterruptedAi && !sessionEnded) {
      ttsCancel(); 
      handleEndOfAiSpeechStream(); 
      setUserInterruptedAi(true);
    }
  }, [interimTranscript, isTtsSpeaking, ttsCancel, sessionEnded, userInterruptedAi, handleEndOfAiSpeechStream]);

  useEffect(() => {
    if (finalTranscript.trim() && !isAiGenerating && !isTtsSpeaking && !isProcessingUserMessage && !sessionEnded && !agentPreparingInitialStatement && !isRinging) {
      if(trainingModule.agentInitiatesConversation && !hasAgentInitiated) return; 
      
      const interrupted = userInterruptedAi;
      handleUserMessage(finalTranscript, interrupted);
      resetFinalTranscript();
    }
  }, [finalTranscript, isAiGenerating, isTtsSpeaking, handleUserMessage, resetFinalTranscript, sessionEnded, userInterruptedAi, trainingModule.agentInitiatesConversation, hasAgentInitiated, isProcessingUserMessage, agentPreparingInitialStatement, isRinging]);

  useEffect(() => {
    if (!browserSupportsSpeechRecognition || sessionEnded || showFeedbackPage) {
        if(isListening) stopListening(); 
        return;
    }
    
    const shouldBeListening = !isTtsSpeaking && !isAiGenerating && !isProcessingUserMessage && !userInterruptedAi && !agentPreparingInitialStatement && !isRinging;

    if (shouldBeListening) {
      if (!isListening) startListening();
    } else {
      if (isListening) stopListening();
    }
  }, [
      isTtsSpeaking, isAiGenerating, isListening, startListening, stopListening, 
      browserSupportsSpeechRecognition, sessionEnded, isProcessingUserMessage, 
      userInterruptedAi, agentPreparingInitialStatement, isRinging, showFeedbackPage
  ]);
  

  useEffect(() => {
    if (exasperatedEndMessage && !sessionEnded) { 
        setSessionEnded(true); 
    }
    if (aiInitiatedSatisfactoryEnd && !sessionEnded) {
        setSessionEnded(true);
    }
  }, [exasperatedEndMessage, aiInitiatedSatisfactoryEnd, sessionEnded]);

  useEffect(() => {
    if (sessionEnded && !isEvaluating && !showFeedbackPage) {
        handleEndSessionAndEvaluate();
    }
  }, [sessionEnded, isEvaluating, showFeedbackPage, handleEndSessionAndEvaluate]);


  const EndSessionButton: React.FC = () => (
    <button
        onClick={() => {
            if (!sessionEnded) setSessionEnded(true); 
        }}
        disabled={isEvaluating || showFeedbackPage || (trainingModule.agentInitiatesConversation && !hasAgentInitiated && !sessionEnded && !isRinging && !agentPreparingInitialStatement) }
        className="group relative inline-flex items-center justify-center px-3 py-2 bg-slate-100 hover:bg-red-100 border border-slate-300 hover:border-red-400 rounded-lg text-slate-700 hover:text-red-600 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 focus:ring-offset-brand-surface disabled:opacity-50 disabled:cursor-not-allowed"
        aria-label="End Session"
    >
        <PowerIcon className="w-5 h-5 transition-colors duration-200" />
        <span className="absolute left-full transform -translate-x-2 opacity-0 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300 ease-out whitespace-nowrap bg-slate-700 text-white text-xs px-2 py-1 rounded shadow-lg ml-2 pointer-events-none">
            End Session
        </span>
    </button>
  );

  const FeedbackDisplay: React.FC = () => {
    if (!evaluationScores || !aiEvaluationMetrics) {
        return <div className="p-8 text-center text-brand-text-medium">Loading feedback details...</div>;
    }
    const scoreItems = [
        { label: "Successful Call Resolution", score: evaluationScores.successfulTermination, max: SCORE_SUCCESSFUL_TERMINATION, justification: aiInitiatedSatisfactoryEnd ? "AI positively concluded the session." : (exasperatedEndMessage ? `Session ended by AI: ${exasperatedEndMessage}` : (aiEvaluationMetrics.aiWouldHaveConsideredSatisfactoryEnd ? "You ended the session; AI assessed it was a suitable point." : "Session ended by user.")), icon: <ShieldCheckIcon className="w-6 h-6 mr-3 text-brand-accent"/> },
        { label: "Politeness & Professionalism", score: evaluationScores.politeness, max: SCORE_POLITENESS_MAX, justification: aiEvaluationMetrics.politenessJustification, icon: <UserIcon className="w-6 h-6 mr-3 text-brand-accent"/> },
        { label: "Sentiment Management", score: evaluationScores.sentimentStability, max: SCORE_SENTIMENT_STABILITY, justification: sentimentNeverWorsened ? "AI sentiment remained stable or improved throughout." : "AI sentiment worsened during the interaction.", icon: <ChatBubbleLeftRightIcon className="w-6 h-6 mr-3 text-brand-accent"/>},
        { label: "Scenario Understanding & Application", score: evaluationScores.understanding, max: SCORE_UNDERSTANDING_MAX, justification: aiEvaluationMetrics.understandingJustification, icon: <AcademicCapIcon className="w-6 h-6 mr-3 text-brand-accent"/>},
    ];

    const totalPercentage = (evaluationScores.totalScore / SCORE_TOTAL_MAX) * 100;
    let progressColor = 'bg-brand-danger';
    if (totalPercentage >= 80) progressColor = 'bg-brand-success';
    else if (totalPercentage >= 50) progressColor = 'bg-brand-warning';


    return (
        <div className="flex-grow flex flex-col p-6 md:p-8 overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
                <h3 className="text-3xl font-bold text-brand-text">Training Feedback</h3>
                <Button onClick={() => navigate(ROUTES.MEMBER_DASHBOARD)} variant="secondary" size="sm" leftIcon={<ArrowLeftIcon className="w-4 h-4"/>}>
                    Back to Dashboard
                </Button>
            </div>

            <div className="mb-8 p-6 bg-brand-surface-alt rounded-xl shadow-md border border-slate-200">
                <div className="flex flex-col sm:flex-row items-center justify-between">
                    <div className="mb-4 sm:mb-0">
                        <p className="text-sm text-brand-text-medium">Overall Score</p>
                        <p className="text-5xl font-bold text-brand-accent">{evaluationScores.totalScore} <span className="text-3xl text-brand-text-light">/ {SCORE_TOTAL_MAX}</span></p>
                    </div>
                    <div className="w-full sm:w-48">
                         <div className="w-full bg-slate-200 rounded-full h-4 shadow-inner">
                            <div className={`${progressColor} h-4 rounded-full transition-all duration-700 ease-out`} style={{width: `${totalPercentage}%`}}></div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="space-y-6 mb-8">
                {scoreItems.map(item => (
                    <div key={item.label} className="p-4 bg-brand-surface rounded-lg shadow border border-slate-200">
                        <div className="flex items-center mb-2">
                           {item.icon}
                            <h4 className="text-lg font-semibold text-brand-text">{item.label}</h4>
                            <span className="ml-auto text-lg font-semibold text-brand-accent">{item.score}<span className="text-sm text-brand-text-light"> / {item.max}</span></span>
                        </div>
                        <p className="text-sm text-brand-text-medium italic">{item.justification}</p>
                    </div>
                ))}
            </div>
            
            <div className="p-4 bg-brand-surface-alt rounded-lg shadow border border-slate-200">
                 <div className="flex items-center mb-2">
                    <LightBulbIcon className="w-6 h-6 mr-3 text-brand-accent"/>
                    <h4 className="text-lg font-semibold text-brand-text">AI's Overall Summary</h4>
                </div>
                <p className="text-sm text-brand-text-medium whitespace-pre-wrap">{aiEvaluationMetrics.overallSummary || "No summary provided."}</p>
            </div>
        </div>
    );
  };


  return (
    <div className="flex flex-col h-[calc(100vh-6rem)] max-w-4xl mx-auto bg-brand-surface shadow-xl rounded-xl overflow-hidden border border-slate-200 text-brand-text" role="application">
      <style>{`
        @keyframes pulseSimple { 0%, 100% { opacity: 0.3; } 50% { opacity: 1; } }
        @keyframes pingEffect {
          0% { transform: scale(0.8); opacity: 0.8; }
          50% { transform: scale(1.2); opacity: 0.4; }
          100% { transform: scale(0.8); opacity: 0.8; }
        }
        .animate-voice-pulse circle { animation: pingEffect 1.5s ease-in-out infinite; }
        .animate-voice-pulse circle:nth-child(2) { animation-delay: 0.3s; }
        .animate-voice-pulse circle:nth-child(3) { animation-delay: 0.6s; }
      `}</style>
      
      {!showFeedbackPage ? (
        <>
            <div className="p-4 border-b border-slate-200 flex justify-between items-center bg-brand-surface"> 
                <h2 className="text-xl font-semibold text-brand-text truncate" title={trainingModule.name}>{trainingModule.name}</h2>
                <EndSessionButton />
            </div>

            {trainingModule.showSentimentBar && <SentimentBar currentLevel={currentSentimentLevel} />}
            
            {(sttError || ttsError) && !sessionEnded && ( 
                <div className="p-2 bg-red-50 text-red-700 text-xs text-center border-b border-red-200 flex items-center justify-center space-x-2" role="alert">
                <ExclamationTriangleIcon className="w-4 h-4 text-red-400" />
                <span>{sttError ? `Mic: ${sttError}` : ''}{sttError && ttsError ? ' | ' : ''}{ttsError ? `Audio: ${ttsError}` : ''}</span>
                </div>
            )}
            
            <div className="flex-grow flex flex-col justify-center items-center p-6 md:p-10 relative overflow-hidden bg-brand-surface"> 
                <CentralAnimationDisplay 
                    isTtsSpeaking={isTtsSpeaking}
                    isListeningActive={isListening && !!interimTranscript.trim()}
                    isAiGenerating={isAiGenerating}
                    sessionEnded={sessionEnded && !isEvaluating && !showFeedbackPage} 
                    isEvaluating={isEvaluating}
                    exasperatedEndMessage={exasperatedEndMessage}
                    agentIsInitiating={agentPreparingInitialStatement || (trainingModule.agentInitiatesConversation && !hasAgentInitiated && !sessionEnded)}
                    isRinging={isRinging}
                />
            </div>

            <div className="p-3 border-t border-slate-200 flex items-center justify-end bg-slate-50"> 
                <MicStatusIndicator 
                    isListening={isListening} 
                    sttError={sttError}
                    sessionEnded={sessionEnded || isEvaluating || showFeedbackPage}
                />
            </div>
        </>
      ) : (
        <FeedbackDisplay />
      )}
    </div>
  );
};