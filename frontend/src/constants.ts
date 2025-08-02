

export const APP_NAME = "Vetero";

export const ROUTES = {
  LANDING: '/',
  AUTH: '/auth',
  ADMIN_DASHBOARD: '/admin',
  MEMBER_DASHBOARD: '/member',
  TRAINING_SESSION: '/training/:moduleId',
};

// Gemini Models
export const GEMINI_TEXT_MODEL = "gemini-2.5-flash-preview-04-17";

// API Keys - FOR LOCAL DEVELOPMENT ONLY!
// Gemini API Key (DEV_ONLY_GEMINI_API_KEY) has been removed.
// It must now be provided via the process.env.API_KEY environment variable.
// DO NOT COMMIT YOUR ACTUAL KEYS TO A PUBLIC REPOSITORY.
export const DEV_ONLY_ELEVENLABS_API_KEY: string = "sk_23c13c196397a376d57d927b5e9983d004a679fda69fa4a6";

export const LOCAL_STORAGE_KEYS = {
  USERS: 'sl_users',
  CURRENT_USER: 'sl_currentUser',
  COMPANIES: 'sl_companies',
  FILES: 'sl_files',
  TRAINING_MODULES: 'sl_trainingModules',
  TRAINING_ATTEMPTS: 'sl_trainingAttempts', // Added for storing past attempts
};

// ElevenLabs Configuration
export const ELEVENLABS_API_BASE_URL = "https://api.elevenlabs.io/v1"; 
export const ELEVENLABS_DEFAULT_VOICE_ID = "pFZP5JQG7iQjIQuC4Bku"; // Rachel
export const ELEVENLABS_MODEL_ID = "eleven_multilingual_v2"; 

export const EMOTION_MAP: { [key: string]: string } = {
  happy: '😊',
  sad: '😢',
  thinking: '🤔',
  confused: '❓',
  neutral: '🙂',
  empathetic: '🤗',
  excited: '🤩',
  surprised: '😮',
  informative: 'ℹ️', 
  encouraging: '👍',
  challenging: '🧐', 
  listening: '👂', 
  impatient: '😒', 
  frustrated: '😤', 
  default: '🤖' 
};

export const DEFAULT_EMOJI = EMOTION_MAP.default;

export const ALLOWED_EMOTIONS_FOR_AI = [
  "happy", "sad", "thinking", "confused", "neutral", 
  "empathetic", "excited", "surprised", "informative", 
  "encouraging", "challenging", "impatient", "frustrated"
];

// Text-to-Speech Speed
export const BROWSER_TTS_RATE = 1.2; // Adjust as needed. 1 is normal, >1 is faster.

// Sentiment Configuration
export const SENTIMENT_LEVELS: { [key: number]: string } = {
  0: 'Amiable',
  1: 'Cooperative',
  2: 'Neutral',
  3: 'Impatient',
  4: 'Frustrated',
  5: 'Exasperated'
};
export const MAX_SENTIMENT_LEVEL = 5;
export const DEFAULT_INITIAL_SENTIMENT_LEVEL = 0; // Amiable

export const SENTIMENT_COLORS: { [key: number]: string } = {
  0: 'bg-green-500',    // Amiable
  1: 'bg-lime-500',     // Cooperative
  2: 'bg-yellow-400',   // Neutral
  3: 'bg-orange-500',   // Impatient
  4: 'bg-red-500',      // Frustrated
  5: 'bg-red-700'       // Exasperated
};
export const SENTIMENT_TEXT_COLORS: { [key: number]: string } = {
  0: 'text-green-700', // Darker green for better contrast on light bg
  1: 'text-lime-700',     
  2: 'text-yellow-700',   
  3: 'text-orange-800', // Kept darker   
  4: 'text-red-700',      // Darker red for better contrast
  5: 'text-red-100' // Lighter text for darker red bg      
};

// Feedback Scoring Weights
export const SCORE_SUCCESSFUL_TERMINATION = 30;
export const SCORE_POLITENESS_MAX = 20;
export const SCORE_SENTIMENT_STABILITY = 20;
export const SCORE_UNDERSTANDING_MAX = 30;
export const SCORE_TOTAL_MAX = SCORE_SUCCESSFUL_TERMINATION + SCORE_POLITENESS_MAX + SCORE_SENTIMENT_STABILITY + SCORE_UNDERSTANDING_MAX; // 100

// Default Prompts for Training Module Creation
export const DEFAULT_AI_PERSONA_PROMPT = `You are playing a role in a training simulation. The trainee is interacting with you.
Your specific persona is: [Specify AI's Role].
The scenario is: [Describe the situation].
The trainee's objective is: [Describe what the trainee needs to achieve].

Begin the conversation naturally from your persona's perspective. Your speech should reflect the persona and situation.
Do not break character or mention that this is a training exercise or simulation.
If you (the AI agent) are configured to initiate the conversation, deliver your opening line. Otherwise, wait for the trainee to speak first and then respond in character.`;

export const DEFAULT_EVALUATION_CRITERIA = `Consider the following aspects of the trainee's performance when forming your evaluation. Your evaluation will be used to generate a structured feedback report.

- Clarity of Communication: Assess if the trainee used clear, concise language. 
    - Was their speech free of jargon unless appropriate for the scenario? 
    - Did they articulate points logically and use complete sentences? 
    - Was their pacing and volume appropriate for a professional conversation?
    - Did they avoid excessive use of filler words (um, uh, like)?
- Accuracy of Information: If document context was provided, did the trainee correctly reference details from it? 
    - Was the information they provided factual and relevant to the scenario? 
    - Did they avoid making unsupported claims or providing misinformation?
    - If unsure, did they appropriately state they would find out, rather than guessing?
- Problem Solving / Objective Achievement: Evaluate how effectively the trainee identified the core issue or need presented in the scenario. 
    - Did they propose relevant solutions or take appropriate actions towards achieving their stated objective? 
    - Did they adapt their approach based on the AI's responses and the evolving situation?
    - Did they demonstrate strategic thinking in their approach to the objective?
- Professionalism & Tone: Did the trainee maintain a professional, respectful, and appropriate tone throughout the interaction? 
    - Consider their politeness, patience, and overall demeanor. 
    - Did they avoid interrupting inappropriately and practice good turn-taking? 
    - Was their language suitable for the context (customer service, sales call)?
    - Did they use appropriate greetings and closings for the interaction?
    - Did they manage their own emotional responses professionally, even if your persona was challenging?
- Active Listening & Empathy: Did the trainee demonstrate good listening skills?
    - Did they acknowledge your (the AI's) points and not interrupt inappropriately?
    - Did they ask relevant clarifying questions to ensure understanding?
    - Did they paraphrase or summarize key points to confirm understanding when necessary?
    - If the scenario involved emotions from your persona (frustration, confusion), did they show appropriate empathy or understanding towards your persona's situation? 
- Adherence to Instructions/Scenario & Document Use: How well did the trainee follow any specific instructions relevant to the scenario? 
    - If a document was provided as context, how effectively did they use, reference, or integrate information from it into their responses? 
    - Did their actions and decisions align with the overall goal of the training module?
    - Did they stay in character as their defined role (sales representative, support agent) throughout the simulation?

Synthesize these observations into your 'politenessRating', 'understandingRating', their respective justifications, and the 'overallSummary'.
- For 'politenessRating', focus specifically on the trainee's professionalism, tone, respectfulness, patience, and turn-taking.
- For 'understandingRating', focus on their grasp of the subject matter, understanding and application of document content (if applicable), problem-solving ability, active listening skills related to comprehension, and adherence to the scenario's demands.
- The 'overallSummary' should be a concise qualitative overview of their performance, highlighting key strengths and specific areas for improvement based on these criteria.`;

export interface ScenarioTemplate {
  name: string;
  persona: string;
  situation: string;
  traineeObjective: string;
}

export const SCENARIO_TEMPLATES: ScenarioTemplate[] = [
  {
    name: "Unhappy Customer (Refund Request)",
    persona: "an unhappy customer who recently purchased a product/service from the trainee's company.",
    situation: "The product/service is faulty, not as described, or did not meet their expectations. They are frustrated and are calling to demand a full refund. They might be a bit emotional.",
    traineeObjective: "to de-escalate the customer's frustration using active listening and empathy, thoroughly understand the core issue with the product/service, explore possible solutions (such as repair, exchange, or refund, referencing company policy from the provided document), and aim to retain the customer's goodwill if possible, even if a refund is processed."
  },
  {
    name: "Proactive Follow-up (Service Info)",
    persona: "a contact at a prospective client company who previously showed interest in your offerings. They are now receiving your follow-up sales call.",
    situation: "As a sales/account representative for your company, you are proactively calling this contact. They are open to learning more about a specific product or premium service, particularly its features, benefits, and pricing. They may have some basic awareness but are looking for a more tailored explanation from you.",
    traineeObjective: "to re-engage the contact, build rapport, understand their needs more deeply by asking good questions, clearly explain the relevant product/service, accurately answer questions about pricing/packages using the provided document, articulate the value proposition effectively, and secure a concrete next step, such as scheduling a detailed demo or sending a formal proposal."
  },
  {
    name: "B2B Sales Call (New Prospect)",
    persona: "a busy mid-level manager or decision-maker at a potential B2B client company. They have agreed to take your introductory sales call (or are receiving your cold call) and have limited time.",
    situation: "As a sales representative for your company, you are making an introductory call (either scheduled or a well-researched cold call) to this prospect to explore if their company has needs that your products/services can address. The prospect is willing to listen for a short period but needs to see relevance quickly.",
    traineeObjective: "to build initial rapport, effectively qualify the prospect by asking targeted questions to understand their business challenges, current solutions, and potential needs (pain points), concisely introduce your company's relevant solutions (linking to the document for specifics if prompted), and secure a concrete next step, such as a follow-up meeting with more stakeholders or a detailed product demonstration."
  },
  {
    name: "Scheduled Product Demo Call",
    persona: "a key contact from a prospective client company. They are attending this scheduled product/service demonstration call, which you (the trainee) are conducting.",
    situation: "You are leading this scheduled demonstration call for the client (AI persona). The client has specific questions prepared and is keen to see how your product can address their previously discussed pain points or fit their workflow. They are actively evaluating your solution against potential alternatives.",
    traineeObjective: "to effectively conduct the product/service demonstration, tailoring it to the client's known needs and use cases, highlight key benefits and ROI using document references where applicable, confidently answer detailed questions, professionally address any concerns or objections, and secure commitment for the next step in the sales process (e.g., trial, pilot project, or purchase)."
  },
   {
    name: "Complex Technical Support Inquiry",
    persona: "a customer experiencing a non-trivial technical problem with a recently purchased high-tech gadget from the trainee's company. They've tried basic troubleshooting from the manual (which is the provided document) but are stuck and getting frustrated.",
    situation: "The customer is calling the support line. They are articulate but clearly annoyed that the product isn't working as expected. They expect the trainee (acting as a support agent for their company) to understand the product (based on the document) and guide them to a solution or a clear next step (like an RMA or escalation).",
    traineeObjective: "to actively listen to the customer's issue, ask targeted diagnostic questions (referencing the product manual/document for potential troubleshooting steps), demonstrate empathy for their frustration, clearly explain potential solutions or next steps, and resolve the issue or escalate it appropriately, all while maintaining a calm and professional demeanor."
  }
];
