import { TrainingModule, TrainingAttempt } from '../types';
import { trainingApi } from './api';

// Get assigned training modules
export const getAssignedTrainingModules = async (): Promise<TrainingModule[]> => {
  return trainingApi.getAssignedModules();
};

// Get training module by ID
export const getTrainingModule = async (moduleId: string): Promise<TrainingModule> => {
  return trainingApi.getModule(moduleId);
};

// Submit training attempt
export const submitTrainingAttempt = async (attemptData: {
  moduleId: string;
  messages: any[];
  evaluationMetrics: any;
  feedbackScores: any;
}): Promise<TrainingAttempt> => {
  return trainingApi.createAttempt(attemptData);
};

// Get user's training attempts
export const getUserTrainingAttempts = async (moduleId?: string): Promise<TrainingAttempt[]> => {
  return trainingApi.getAttempts({ moduleId });
};