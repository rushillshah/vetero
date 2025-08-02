

import React, { useState } from 'react';
import Button from '../common/Button';
import Input from '../common/Input';
import { UploadedFile, User } from '../../types';
import { 
    SENTIMENT_LEVELS, 
    DEFAULT_INITIAL_SENTIMENT_LEVEL,
    DEFAULT_AI_PERSONA_PROMPT,
    DEFAULT_EVALUATION_CRITERIA,
    SCENARIO_TEMPLATES, // Import new templates
    ScenarioTemplate // Import type for templates
} from '../../constants';

interface TrainingCreatorProps {
  uploadedFiles: UploadedFile[];
  currentUser: User;
  onCreateTraining: (
    name: string, 
    fileId: string, 
    adminPrompt: string, 
    evaluationCriteria?: string, 
    agentInitiatesConversation?: boolean,
    initialSentimentLevel?: number,
    showSentimentBar?: boolean
  ) => void;
  isLoading?: boolean;
}

const TrainingCreator: React.FC<TrainingCreatorProps> = ({ uploadedFiles, onCreateTraining, isLoading }) => {
  const [moduleName, setModuleName] = useState('');
  const [selectedFileId, setSelectedFileId] = useState<string>('');
  const [adminPrompt, setAdminPrompt] = useState(DEFAULT_AI_PERSONA_PROMPT);
  const [evaluationCriteria, setEvaluationCriteria] = useState(DEFAULT_EVALUATION_CRITERIA);
  const [agentInitiates, setAgentInitiates] = useState(false);
  const [initialSentiment, setInitialSentiment] = useState<number>(DEFAULT_INITIAL_SENTIMENT_LEVEL);
  const [showSentimentBar, setShowSentimentBar] = useState(true); // Default to true
  const [error, setError] = useState<string | null>(null);

  const applyScenarioTemplate = (template: ScenarioTemplate) => {
    let populatedPrompt = DEFAULT_AI_PERSONA_PROMPT;
    populatedPrompt = populatedPrompt.replace("[Specify AI's Role]", template.persona);
    populatedPrompt = populatedPrompt.replace("[Describe the situation]", template.situation);
    populatedPrompt = populatedPrompt.replace("[Describe what the trainee needs to achieve]", template.traineeObjective);
    setAdminPrompt(populatedPrompt);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!moduleName || !selectedFileId || !adminPrompt) {
      setError('Module Name, File, and AI Persona Prompt are required.');
      return;
    }
    onCreateTraining(moduleName, selectedFileId, adminPrompt, evaluationCriteria, agentInitiates, initialSentiment, showSentimentBar);
    setModuleName('');
    setSelectedFileId('');
    setAdminPrompt(DEFAULT_AI_PERSONA_PROMPT); // Reset to default
    setEvaluationCriteria(DEFAULT_EVALUATION_CRITERIA); // Reset to default
    setAgentInitiates(false);
    setInitialSentiment(DEFAULT_INITIAL_SENTIMENT_LEVEL);
    setShowSentimentBar(true);
  };

  return (
    <div className="p-4 border border-slate-300 rounded-lg bg-white shadow mt-6">
      <h3 className="text-lg font-semibold mb-3 text-neutral-dark">Create New Training Module</h3>
      {error && <p className="text-xs text-red-600 mb-2">{error}</p>}
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Training Module Name"
          id="moduleName"
          value={moduleName}
          onChange={(e) => setModuleName(e.target.value)}
          placeholder="Sales Pitch Simulation"
          required
          className="bg-white" 
        />
        <div>
          <label htmlFor="fileSelect" className="block text-sm font-medium text-neutral-medium mb-1">
            Select Content File
          </label>
          {uploadedFiles.length > 0 ? (
            <select
              id="fileSelect"
              value={selectedFileId}
              onChange={(e) => setSelectedFileId(e.target.value)}
              required
              className="w-full px-3 py-2 border border-slate-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-dark focus:border-primary-dark sm:text-sm bg-white"
            >
              <option value="" disabled>-- Select a file --</option>
              {uploadedFiles.map(file => (
                <option key={file.id} value={file.id}>{file.name}</option>
              ))}
            </select>
          ) : (
            <p className="text-sm text-neutral-medium">No files uploaded yet. Please upload a file first.</p>
          )}
        </div>
        <div>
          <label htmlFor="adminPrompt" className="block text-sm font-medium text-neutral-medium mb-1">
            AI Persona / Scenario Prompt
          </label>
          <textarea
            id="adminPrompt"
            value={adminPrompt}
            onChange={(e) => setAdminPrompt(e.target.value)}
            rows={10} // Increased rows for better visibility of default prompt and longer templates
            className="w-full px-3 py-2 border border-slate-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-dark focus:border-primary-dark sm:text-sm bg-white"
            placeholder="Define the AI's role for a 'Customer Complaint Resolution' scenario, outlining the customer's issue and the trainee's goal to achieve a satisfactory resolution."
            required
          />
           <p className="mt-1 text-xs text-neutral-medium">
            This prompt defines how the AI will behave. Be specific. You can use a template below or write your own. Remember to fill in any remaining bracketed placeholders if customizing.
          </p>
          <div className="mt-2">
            <p className="text-xs text-neutral-medium mb-1.5">Or, start with a template:</p>
            <div className="flex flex-wrap gap-2">
              {SCENARIO_TEMPLATES.map(template => (
                <Button
                  key={template.name}
                  type="button" // Important: set type to button to prevent form submission
                  size="sm"
                  variant="ghost"
                  onClick={() => applyScenarioTemplate(template)}
                  className="text-xs !px-2.5 !py-1.5 border border-slate-300 hover:bg-brand-accent/10 hover:border-brand-accent" 
                >
                  {template.name}
                </Button>
              ))}
            </div>
          </div>
        </div>
        <div>
          <label htmlFor="evaluationCriteria" className="block text-sm font-medium text-neutral-medium mb-1">
            Evaluation Criteria (Optional, but recommended)
          </label>
          <textarea
            id="evaluationCriteria"
            value={evaluationCriteria}
            onChange={(e) => setEvaluationCriteria(e.target.value)}
            rows={8} // Increased rows for better visibility of default criteria
            className="w-full px-3 py-2 border border-slate-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-dark focus:border-primary-dark sm:text-sm bg-white"
            placeholder="Key points: Clarity of communication, Accuracy of information, Ability to handle objections, Professionalism."
          />
           <p className="mt-1 text-xs text-neutral-medium">
            Define what the AI should evaluate the trainee on. This will be used for generating feedback.
          </p>
        </div>
        <div className="flex items-center space-x-6">
            <div className="flex items-center">
                <input
                    id="agentInitiates"
                    name="agentInitiates"
                    type="checkbox"
                    checked={agentInitiates}
                    onChange={(e) => setAgentInitiates(e.target.checked)}
                    className="h-4 w-4 text-primary border-slate-300 rounded focus:ring-primary"
                />
                <label htmlFor="agentInitiates" className="ml-2 block text-sm text-neutral-medium">
                    AI Agent Starts Conversation
                </label>
            </div>
            <div className="flex items-center">
                <input
                    id="showSentimentBar"
                    name="showSentimentBar"
                    type="checkbox"
                    checked={showSentimentBar}
                    onChange={(e) => setShowSentimentBar(e.target.checked)}
                    className="h-4 w-4 text-primary border-slate-300 rounded focus:ring-primary"
                />
                <label htmlFor="showSentimentBar" className="ml-2 block text-sm text-neutral-medium">
                    Show Sentiment Bar
                </label>
            </div>
        </div>
        <div>
          <label htmlFor="initialSentiment" className="block text-sm font-medium text-neutral-medium mb-1">
            Initial AI Sentiment
          </label>
          <select
            id="initialSentiment"
            value={initialSentiment}
            onChange={(e) => setInitialSentiment(Number(e.target.value))}
            className="w-full px-3 py-2 border border-slate-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-dark focus:border-primary-dark sm:text-sm bg-white"
          >
            {Object.entries(SENTIMENT_LEVELS).map(([level, name]) => (
              <option key={level} value={level}>{name}</option>
            ))}
          </select>
          <p className="mt-1 text-xs text-neutral-medium">
            Sets the starting mood of the AI. It will change based on user interaction.
          </p>
        </div>
        <Button type="submit" isLoading={isLoading} disabled={isLoading || uploadedFiles.length === 0}>
          Create Training Module
        </Button>
      </form>
    </div>
  );
};

export default TrainingCreator;
