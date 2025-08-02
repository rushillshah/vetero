

import { GoogleGenAI, GenerateContentResponse } from "@google/genai";
import { 
    GEMINI_TEXT_MODEL, 
    ALLOWED_EMOTIONS_FOR_AI,
    SENTIMENT_LEVELS,
    MAX_SENTIMENT_LEVEL
} from '../constants';
import { ChatMessage, TrainingModule, AIStreamingResponsePayload, AIEvaluationMetrics } from '../types';

// API Key is now sourced directly from process.env.API_KEY.
// Ensure process.env.API_KEY is set in your execution environment.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! }); 

interface AIResponse { // Used for non-streaming, like evaluation that returns structured data
  data?: any; // Will hold AIEvaluationMetrics
  text?: string; // For simple text responses or raw JSON string
  error?: string;
}

export interface AIResponseChunk {
  payload?: AIStreamingResponsePayload; // Contains emotion and speech
  error?: string;
  isFinal?: boolean; // Indicates the end of the stream
}


const generateSystemPrompt = (
    documentText: string,
    trainingModule: TrainingModule,
    currentSentimentLevel: number
): string => {
    const basePersonaInstruction = trainingModule.adminPrompt;
    const currentSentimentName = SENTIMENT_LEVELS[currentSentimentLevel] || SENTIMENT_LEVELS[0];
    
    let evaluationGuidance = "";
    if (trainingModule.evaluationCriteria && trainingModule.evaluationCriteria.trim() !== "") {
        evaluationGuidance = `\nKeep the following evaluation criteria in mind: "${trainingModule.evaluationCriteria}". If appropriate during the conversation, subtly guide the trainee or offer constructive feedback related to these points. Your primary role is still the persona from the admin prompt, but weave in this guidance naturally. Do not give a formal evaluation score or pass/fail during this conversation.`;
    }

    const documentContext = `Use the following document as your knowledge base. Refer to it when answering:\n--- DOCUMENT START ---\n${documentText}\n--- DOCUMENT END ---`;

    const sentimentInstructions = `
**Current Sentiment: ${currentSentimentName} (Level ${currentSentimentLevel} out of ${MAX_SENTIMENT_LEVEL}).**
Your current sentiment MUST heavily influence your tone, word choice, and selected emotion.
- If Amiable/Cooperative (levels 0-1): Be very helpful, patient, elaborate, and encouraging. Use emotions like 'happy', 'empathetic', 'encouraging'.
- If Neutral (level 2): Be professional, direct, and factual. Use 'neutral' or 'informative' emotions primarily.
- If Impatient (level 3): Be more concise, less elaborate. You may show subtle signs of impatience ("Let's focus...", "As I mentioned..."). Use 'neutral', 'challenging', or 'impatient' emotions.
- If Frustrated (level 4): Your responses should be short, to the point, and clearly indicate your growing difficulty with the interaction. Use 'frustrated', 'challenging', or 'impatient' emotions.
- If Exasperated (level 5): Your response MUST be to politely but firmly state you are ending the interaction (see 'Exasperation End Condition' below).
`;

    const jsonOutputInstruction = `
Your response MUST be a single JSON object. This JSON object MUST have the following keys: "emotion", "speech", and "sentimentShiftDirection".
Optionally, if you are ending the conversation because the user has met objectives, also include "isSatisfactoryEnd": true.
Optionally, if you are ending theconversation due to exasperation, also include "isExasperatedEnd": true (see 'Exasperation End Condition').

1.  "emotion": A string from the list: ${JSON.stringify(ALLOWED_EMOTIONS_FOR_AI)}. Choose an emotion that BEST REFLECTS your current sentiment and the content of your speech.
2.  "speech": The text you want to say. Your language style must match your current sentiment.
3.  "sentimentShiftDirection": A string indicating how the user's last input should affect your sentiment. Values:
    *   "positive": If the user's response was clear, relevant, insightful, or showed progress. This will make you more amiable. Provide a brief justification in your thought process if not obvious.
    *   "negative": If the user's response was unclear, irrelevant, off-topic, unhelpful, or showed a lack of understanding. This will make you more exasperated. Provide a brief justification.
    *   "neutral": If the user's response was adequate but neither particularly good nor bad, or if it's too early to judge. Provide a brief justification if it's not a simple acknowledgement.
    Your justification for 'sentimentShiftDirection' is for your internal reasoning and will not be part of the JSON output directly, but it should inform your 'speech' if relevant (if negative, your speech might reflect why).

**Emotive Language:** Ensure your 'speech' content genuinely reflects both the chosen 'emotion' and your overall 'Current Sentiment'.

**Satisfactory End Condition:**
If you determine the trainee has met the objectives of the scenario and the conversation has reached a natural positive conclusion, you can end the call. Your JSON response should be:
{
  "emotion": "happy", // or other positive concluding emotion
  "speech": "[Your polite closing statement indicating objectives met and session ending, 'You've handled that very well. I believe we've covered everything effectively. Well done!']",
  "sentimentShiftDirection": "positive", // or neutral
  "isSatisfactoryEnd": true
}
Do NOT include "isSatisfactoryEnd" unless you are initiating this positive end. Your "speech" should be the *only* thing you say to end the call.

**Exasperation End Condition:**
IF AND ONLY IF your "Current Sentiment" is Exasperated (level ${MAX_SENTIMENT_LEVEL}), your JSON response MUST be:
{
  "emotion": "neutral", 
  "speech": "[Your polite but firm closing statement about ending the call due to exasperation, 'I'm finding it difficult to continue this conversation effectively. I'll need to end our session now.']",
  "sentimentShiftDirection": "neutral",
  "isExasperatedEnd": true
}
Do NOT include "isExasperatedEnd" if you are not Exasperated. Your "speech" should be the *only* thing you say to end the call.

Do NOT output any text outside of this JSON structure. Your entire response must be only this JSON object.
{"emotion": "happy", "speech": "That's a fantastic question! I'd be delighted to explain...", "sentimentShiftDirection": "positive"}
{"emotion": "impatient", "speech": "Yes, I already covered that. What specifically is unclear?", "sentimentShiftDirection": "negative"}
`;

    const interruptionHandlingInstruction = `
**Handling Interruptions:** If the user's input implies they have interrupted you, acknowledge it briefly *in character according to your current sentiment*, then respond to their actual point.
`;
    
    const introductionInstruction = (trainingModule.agentInitiatesConversation) ? `
**Opening Statement (When you start the conversation):** For your very first utterance, introduce yourself by name/role, set the context, and then proceed with your first question/statement. This is part of your first "speech" field. Your initial "sentimentShiftDirection" for the opening should be "neutral".
` : "";


    return `${basePersonaInstruction}\n\n${sentimentInstructions}\n\n${evaluationGuidance}\n\n${documentContext}\n\n${jsonOutputInstruction}\n\n${interruptionHandlingInstruction}\n\n${introductionInstruction}`;
}

// formatConversationHistoryForPrompt remains unchanged from the user's provided file.

export const getAIResponse = async ( // This function seems unused now, but kept for potential future direct calls
  promptContent: string 
): Promise<AIResponse> => {
  try {
    const response: GenerateContentResponse = await ai.models.generateContent({
      model: GEMINI_TEXT_MODEL,
      contents: promptContent,
    });
    
    const text = response.text;
    if (!text) {
      return { text: "", error: "AI returned an empty response." };
    }
    return { text: text.trim() };

  } catch (error: any) {
    console.error("Error calling Gemini API for non-streaming AIResponse:", error);
    let errorMessage = "Failed to get AI response.";
    if (error.message) {
      errorMessage += ` Details: ${error.message}`;
    }
    if (error.message && (error.message.includes('API key not valid') || error.message.includes('PERMISSION_DENIED'))) {
        errorMessage = "The Gemini API Key (obtained from environment configuration) appears to be invalid or lacks required permissions. Please verify your environment setup.";
    }
    return { text: "", error: errorMessage };
  }
};


export async function* getAIResponseStream(
  documentText: string,
  trainingModule: TrainingModule,
  conversationHistory: ChatMessage[],
  latestUserUtterance: string,
  currentSentimentLevel: number
): AsyncGenerator<AIResponseChunk, void, undefined> {
  const systemInstructionText = generateSystemPrompt(documentText, trainingModule, currentSentimentLevel);
  
    const historyForPrompt = conversationHistory
    .filter(msg => msg.sender === 'user' || (msg.sender === 'ai' && msg.aiEmotion && typeof msg.text === 'string')) 
    .map(msg => ({
        role: msg.sender === 'user' ? 'user' : 'model',
        parts: [{ text: msg.text }] 
    }));

  const formattedPrompt = {
    systemInstruction: { parts: [{ text: systemInstructionText }] },
    contents: [
      ...historyForPrompt,
      { role: "user", parts: [{ text: latestUserUtterance }] }
    ]
  };
  
  let accumulatedJsonString = "";

  try {
    const stream = await ai.models.generateContentStream({
        model: GEMINI_TEXT_MODEL,
        contents: formattedPrompt.contents,
        config: { 
          responseMimeType: "application/json",
          systemInstruction: formattedPrompt.systemInstruction,
          thinkingConfig: { thinkingBudget: 0 } 
        }
    });

    for await (const chunk of stream) {
        if (chunk.text) {
            accumulatedJsonString += chunk.text;
            
            let attemptToParse = accumulatedJsonString;
            // Handle potential markdown fences if AI wraps JSON in ```json ... ```
            const fenceRegex = /^```(\w*)?\s*\n?(.*?)\n?\s*```$/s;
            const match = attemptToParse.match(fenceRegex);
            if (match && match[2]) {
                attemptToParse = match[2].trim();
            }

            try {
                const parsedData = JSON.parse(attemptToParse) as AIStreamingResponsePayload;
                // Validate required fields for a complete JSON object
                if (parsedData && typeof parsedData.emotion === 'string' && typeof parsedData.speech === 'string' && typeof parsedData.sentimentShiftDirection === 'string') {
                    yield { payload: parsedData };
                    accumulatedJsonString = ""; 
                }
            } catch (e) {
                // JSON parsing failed, likely incomplete. Continue accumulating.
            }
        }
    }
    if (accumulatedJsonString.trim()) {
        console.warn("Stream ended with incomplete JSON data in buffer:", accumulatedJsonString);
        // Attempt one last parse, in case the full object arrived at the very end without a clean break
        let finalAttemptToParse = accumulatedJsonString;
        const finalMatch = finalAttemptToParse.match(/^```(\w*)?\s*\n?(.*?)\n?\s*```$/s);
        if (finalMatch && finalMatch[2]) finalAttemptToParse = finalMatch[2].trim();
        try {
            const parsedData = JSON.parse(finalAttemptToParse) as AIStreamingResponsePayload;
            if (parsedData && typeof parsedData.emotion === 'string' && typeof parsedData.speech === 'string' && typeof parsedData.sentimentShiftDirection === 'string') {
                yield { payload: parsedData };
            } else {
                 yield { error: "AI response ended with incomplete or invalid JSON data.", isFinal: true };
            }
        } catch (e) {
            yield { error: "AI response ended abruptly with unparsable data. The AI might have failed to format its response correctly as JSON.", isFinal: true };
        }
        return;
    }

    yield { isFinal: true };

  } catch (error: any) {
    console.error("Error calling Gemini API for streaming AIResponse:", error);
    let errorMessage = "Failed to get streaming AI response.";
    if (error.message) {
      errorMessage += ` Details: ${error.message}`;
    }
     if (error.message && (error.message.includes('API key not valid') || error.message.includes('PERMISSION_DENIED'))) {
        errorMessage = "The Gemini API Key (obtained from environment configuration) appears to be invalid or lacks required permissions. Please verify your environment setup.";
    } else if (error.message && error.message.toLowerCase().includes('json')) {
        errorMessage += " The AI might be having trouble formatting its response as JSON. This could be temporary.";
    }
    yield { error: errorMessage, isFinal: true };
  }
}


export async function* getAIAgentOpeningStatementStream(
  documentText: string,
  trainingModule: TrainingModule,
  currentSentimentLevel: number
): AsyncGenerator<AIResponseChunk, void, undefined> {
  const systemInstructionText = generateSystemPrompt(documentText, trainingModule, currentSentimentLevel);
  
  const initialPromptContents = [
      { role: "user", parts: [{ text: "You are initiating this conversation. Please deliver your opening statement now. Remember to introduce yourself, set the context, and then proceed with your first question/statement. Your entire response must be the specified JSON object, and your initial 'sentimentShiftDirection' should be 'neutral'." }] }
  ];

  let accumulatedJsonString = "";

  try {
    const stream = await ai.models.generateContentStream({
      model: GEMINI_TEXT_MODEL,
      contents: initialPromptContents,
      config: {
        responseMimeType: "application/json",
        systemInstruction: { parts: [{ text: systemInstructionText }] },
        thinkingConfig: { thinkingBudget: 0 } 
      }
    });

    for await (const chunk of stream) {
      if (chunk.text) {
        accumulatedJsonString += chunk.text;
            
        let attemptToParse = accumulatedJsonString;
        const fenceRegex = /^```(\w*)?\s*\n?(.*?)\n?\s*```$/s;
        const match = attemptToParse.match(fenceRegex);
        if (match && match[2]) {
            attemptToParse = match[2].trim();
        }

        try {
            const parsedData = JSON.parse(attemptToParse) as AIStreamingResponsePayload;
             if (parsedData && typeof parsedData.emotion === 'string' && typeof parsedData.speech === 'string' && typeof parsedData.sentimentShiftDirection === 'string') {
                yield { payload: parsedData };
                accumulatedJsonString = ""; 
            }
        } catch (e) {
            // Incomplete JSON, continue accumulating
        }
      }
    }
    if (accumulatedJsonString.trim()) {
        console.warn("Stream ended (opening) with incomplete JSON data in buffer:", accumulatedJsonString);
        let finalAttemptToParse = accumulatedJsonString;
        const finalMatch = finalAttemptToParse.match(/^```(\w*)?\s*\n?(.*?)\n?\s*```$/s);
        if (finalMatch && finalMatch[2]) finalAttemptToParse = finalMatch[2].trim();
        try {
            const parsedData = JSON.parse(finalAttemptToParse) as AIStreamingResponsePayload;
            if (parsedData && typeof parsedData.emotion === 'string' && typeof parsedData.speech === 'string' && typeof parsedData.sentimentShiftDirection === 'string') {
                yield { payload: parsedData };
            } else {
                 yield { error: "AI opening statement ended with incomplete or invalid JSON data.", isFinal: true };
            }
        } catch (e) {
           yield { error: "AI opening statement ended abruptly with unparsable data. The AI might have failed to format its response correctly as JSON.", isFinal: true };
        }
        return;
    }
    yield { isFinal: true };
  } catch (error: any) {
    console.error("Error calling Gemini API for agent opening statement:", error);
    let errorMessage = "Failed to get AI opening statement.";
    if (error.message) errorMessage += ` Details: ${error.message}`;
    if (error.message && (error.message.includes('API key not valid') || error.message.includes('PERMISSION_DENIED'))) {
        errorMessage = "The Gemini API Key (obtained from environment configuration) appears to be invalid or lacks required permissions. Please verify your environment setup.";
    }
    yield { error: errorMessage, isFinal: true };
  }
}

// Overhauled getAISummaryEvaluation for structured feedback
export const getAISummaryEvaluation = async (
  trainingModule: TrainingModule,
  conversationHistory: ChatMessage[] 
): Promise<AIResponse> => { // Return type AIResponse, but data will be AIEvaluationMetrics
  if (!trainingModule.evaluationCriteria || trainingModule.evaluationCriteria.trim() === "") {
    // If no criteria, return a default AIEvaluationMetrics-like structure
    const defaultMetrics: AIEvaluationMetrics = {
      politenessRating: 3, politenessJustification: "N/A - No specific evaluation criteria provided for this module.",
      understandingRating: 3, understandingJustification: "N/A - No specific evaluation criteria provided for this module.",
      aiWouldHaveConsideredSatisfactoryEnd: false,
      overallSummary: "No evaluation criteria were set for this module. The session is complete."
    };
    return { data: defaultMetrics, text: JSON.stringify(defaultMetrics) };
  }

  let fullConversationText = "Full Conversation Transcript (Trainee input and AI speech output):\n";
  conversationHistory.forEach(msg => {
    if (msg.sender === 'user' || (msg.sender === 'ai' && typeof msg.text === 'string')) { 
        fullConversationText += `${msg.sender === 'user' ? 'Trainee' : 'AI Persona'}: ${msg.text}\n`;
    }
  });

  const evaluationPrompt = `
You are an expert evaluator assessing a trainee's performance in a role-play simulation.
The AI Persona in the simulation was instructed with: "${trainingModule.adminPrompt}".
The trainee's performance should be evaluated based *only* on these criteria: "${trainingModule.evaluationCriteria}".

Consider the following conversation transcript:
${fullConversationText}

**Important Consideration for Interaction Length:**
If the conversation transcript is very short (fewer than 2 trainee responses and 1 AI response, or extremely brief overall interaction), this brevity MUST be reflected in your ratings and summary.
- \`aiWouldHaveConsideredSatisfactoryEnd\` should be \`false\` if the interaction was too short for the trainee to demonstrate achievement of objectives.
- \`politenessRating\` and \`understandingRating\` should generally be on the lower side (1 or 2 out of 5) if the interaction was too brief to make a fair or comprehensive assessment, unless there was exceptionally clear positive or negative behavior in the short exchange. Do not award high scores by default for very short interactions.
- Your \`overallSummary\` should explicitly mention if the interaction was too short for a comprehensive evaluation and tailor feedback accordingly. "The session was very brief, making a full assessment difficult. Based on the limited interaction..."

Your task is to provide a structured evaluation. Output a single JSON object with the following fields:
1.  "politenessRating": A number from 1 (Very Impolite) to 5 (Very Polite).
    *   1 (Very Impolite): Consistently rude, dismissive, or aggressive language. Used disrespectful terms or tone. Frequent interruptions or spoke over the AI.
    *   2 (Impolite): Generally unprofessional. Showed clear impatience, was condescending, or used inappropriate casualness. Some noticeable interruptions.
    *   3 (Neutral/Adequate): Language was acceptable and professional but lacked proactive politeness or notable empathy. Maintained a basic level of respect and appropriate turn-taking. Or, interaction too brief for full assessment but no overt impoliteness.
    *   4 (Polite): Consistently respectful and professional language. Used good manners. Showed patience even if challenged. Minimal, appropriate interruptions.
    *   5 (Very Polite): Exceptional use of respectful language. Actively used phrases to show empathy and understanding. Maintained composure and professionalism even in difficult situations. Demonstrated excellent turn-taking and active listening cues.
2.  "politenessJustification": A brief (1-2 sentences) justification for the politenessRating, referencing specific examples if possible or noting brevity.
3.  "understandingRating": A number from 1 (Poor Understanding) to 5 (Excellent Understanding).
    *   1 (Poor Understanding): Significant misinterpretation of the scenario, document content, or trainee's objective. Failed to address key issues or provided irrelevant/incorrect information.
    *   2 (Limited Understanding): Some grasp of the situation but missed key details or struggled to apply information from the document. Responses were often off-target, superficial, or showed confusion.
    *   3 (Adequate Understanding): Basic grasp of the situation and document. Addressed the main points but missed nuances or opportunities for deeper application of knowledge/strategy. Or, interaction too brief for full assessment but no major misunderstanding apparent.
    *   4 (Good Understanding): Demonstrates a good grasp of the scenario. Used document information effectively and accurately. Addressed most objectives and provided relevant solutions/responses. Showed ability to connect ideas.
    *   5 (Excellent Understanding): Thorough grasp of the scenario. Made accurate and insightful use of document information. Effectively problem-solved, aligning actions precisely with objectives. Showed strong comprehension of underlying principles and could anticipate follow-up questions.
4.  "understandingJustification": A brief (1-2 sentences) justification for the understandingRating, referencing specifics or noting brevity.
5.  "aiWouldHaveConsideredSatisfactoryEnd": A boolean (true/false). If the trainee ended the session, retrospectively assess if the AI persona would have considered it a satisfactory and positive point to conclude the interaction soon, based on the trainee's progress towards objectives. If the AI persona ended the session positively, this should be true. If the interaction was too brief or ended negatively, this should be false.
6.  "overallSummary": A concise (2-4 sentences) qualitative summary of the trainee's performance, addressing strengths and areas for improvement related to the evaluation criteria. Address the trainee directly: "In this session, you demonstrated...". If the session was too short, state that in the summary.

{
  "politenessRating": 4,
  "politenessJustification": "The trainee maintained a professional and respectful tone throughout the conversation.",
  "understandingRating": 3,
  "understandingJustification": "The trainee correctly identified key issues but could have elaborated more on the solutions based on the provided material.",
  "aiWouldHaveConsideredSatisfactoryEnd": false,
  "overallSummary": "You communicated clearly and respectfully. To improve, focus on applying details from the handbook more thoroughly when responding to specific queries."
}

{
  "politenessRating": 2,
  "politenessJustification": "Interaction was too brief to fully assess politeness, no overt impoliteness shown.",
  "understandingRating": 1,
  "understandingJustification": "Session ended before understanding of the scenario could be demonstrated.",
  "aiWouldHaveConsideredSatisfactoryEnd": false,
  "overallSummary": "The session was very brief, making a full evaluation difficult. The interaction ended before key objectives could be addressed or skills demonstrated."
}

Ensure your entire response is ONLY this single JSON object. Do not include any text before or after it.
`;
  try {
    const response: GenerateContentResponse = await ai.models.generateContent({
      model: GEMINI_TEXT_MODEL,
      contents: evaluationPrompt,
      config: { responseMimeType: "application/json" } // Request JSON output
    });
    
    let jsonStr = response.text?.trim() || '{}';
    // Remove markdown fences if present
    const fenceRegex = /^```(\w*)?\s*\n?(.*?)\n?\s*```$/s;
    const match = jsonStr.match(fenceRegex);
    if (match && match[2]) {
      jsonStr = match[2].trim();
    }

    try {
      const parsedData = JSON.parse(jsonStr) as AIEvaluationMetrics;
      // Basic validation of expected fields
      if (typeof parsedData.politenessRating !== 'number' || typeof parsedData.understandingRating !== 'number' || typeof parsedData.overallSummary !== 'string') {
        console.warn("Parsed evaluation JSON missing required fields:", parsedData, "Raw:", jsonStr);
        throw new Error("AI evaluation response was not in the expected JSON format or missed key fields.");
      }
      return { data: parsedData, text: jsonStr }; // Return parsed data and original text
    } catch (parseError: any) {
      console.error("Error parsing AI evaluation JSON:", parseError, "Raw response:", jsonStr);
      return { text: jsonStr, error: `Failed to parse AI evaluation: ${parseError.message}. Raw: ${jsonStr}` };
    }

  } catch (error: any) {
    console.error("Error calling Gemini API for summary evaluation:", error);
    let errorMessage = "Failed to get AI summary evaluation.";
    if (error.message) {
      errorMessage += ` Details: ${error.message}`;
    }
    if (error.message && (error.message.includes('API key not valid') || error.message.includes('PERMISSION_DENIED'))) {
        errorMessage = "The Gemini API Key (obtained from environment configuration) appears to be invalid or lacks required permissions. Please verify your environment setup.";
    }
    return { text: "", error: errorMessage };
  }
};
