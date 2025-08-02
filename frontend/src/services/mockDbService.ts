

import { User, Company, UploadedFile, TrainingModule, TrainingAttempt } from '../types';
import { LOCAL_STORAGE_KEYS } from '../constants';

// Helper to get item from localStorage
const getItem = <T,>(key: string): T | null => {
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : null;
  } catch (error) {
    console.error(`Error getting item ${key} from localStorage`, error);
    return null;
  }
};

// Helper to set item in localStorage
const setItem = <T,>(key: string, value: T): void => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error(`Error setting item ${key} in localStorage`, error);
  }
};

// Users
export const getUsers = (): User[] => getItem<User[]>(LOCAL_STORAGE_KEYS.USERS) || [];
export const saveUsers = (users: User[]): void => setItem(LOCAL_STORAGE_KEYS.USERS, users);
export const addUser = (user: User): void => {
  const users = getUsers();
  saveUsers([...users, user]);
};
export const getUserById = (userId: string): User | undefined => getUsers().find(u => u.id === userId);
export const getUserByEmail = (email: string): User | undefined => getUsers().find(u => u.email.toLowerCase() === email.toLowerCase());
export const updateUser = (updatedUser: User): void => {
  const users = getUsers();
  saveUsers(users.map(u => u.id === updatedUser.id ? updatedUser : u));
};


// Current User (Session)
export const getCurrentUser = (): User | null => getItem<User>(LOCAL_STORAGE_KEYS.CURRENT_USER);
export const setCurrentUser = (user: User): void => setItem(LOCAL_STORAGE_KEYS.CURRENT_USER, user);
export const clearCurrentUser = (): void => localStorage.removeItem(LOCAL_STORAGE_KEYS.CURRENT_USER);

// Companies
export const getCompanies = (): Company[] => getItem<Company[]>(LOCAL_STORAGE_KEYS.COMPANIES) || [];
export const saveCompanies = (companies: Company[]): void => setItem(LOCAL_STORAGE_KEYS.COMPANIES, companies);
export const addCompany = (company: Company): void => {
  const companies = getCompanies();
  saveCompanies([...companies, company]);
};
export const getCompanyById = (companyId: string): Company | undefined => getCompanies().find(c => c.id === companyId);
export const getCompanyByName = (name: string): Company | undefined => getCompanies().find(c => c.name.toLowerCase() === name.toLowerCase());


// Uploaded Files
export const getUploadedFiles = (): UploadedFile[] => getItem<UploadedFile[]>(LOCAL_STORAGE_KEYS.FILES) || [];
export const saveUploadedFiles = (files: UploadedFile[]): void => setItem(LOCAL_STORAGE_KEYS.FILES, files);
export const addUploadedFile = (file: UploadedFile): void => {
  const files = getUploadedFiles();
  saveUploadedFiles([...files, file]);
};
export const getUploadedFileById = (fileId: string): UploadedFile | undefined => getUploadedFiles().find(f => f.id === fileId);
export const getFilesByAdmin = (adminId: string): UploadedFile[] => getUploadedFiles().filter(f => f.adminId === adminId);

// Training Modules
export const getTrainingModules = (): TrainingModule[] => getItem<TrainingModule[]>(LOCAL_STORAGE_KEYS.TRAINING_MODULES) || [];
export const saveTrainingModules = (modules: TrainingModule[]): void => setItem(LOCAL_STORAGE_KEYS.TRAINING_MODULES, modules);
export const addTrainingModule = (module: TrainingModule): void => {
  const modules = getTrainingModules();
  saveTrainingModules([...modules, module]);
};
export const getTrainingModuleById = (moduleId: string): TrainingModule | undefined => getTrainingModules().find(m => m.id === moduleId);
export const getModulesByAdmin = (adminId: string): TrainingModule[] => getTrainingModules().filter(m => m.adminId === adminId);
export const getModulesByIds = (moduleIds: string[]): TrainingModule[] => {
    const allModules = getTrainingModules();
    return allModules.filter(m => moduleIds.includes(m.id));
};

// Training Attempts
export const getTrainingAttempts = (): TrainingAttempt[] => getItem<TrainingAttempt[]>(LOCAL_STORAGE_KEYS.TRAINING_ATTEMPTS) || [];
export const saveTrainingAttempts = (attempts: TrainingAttempt[]): void => setItem(LOCAL_STORAGE_KEYS.TRAINING_ATTEMPTS, attempts);
export const addTrainingAttempt = (attempt: TrainingAttempt): void => {
  const attempts = getTrainingAttempts();
  saveTrainingAttempts([...attempts, attempt]);
};
export const getAttemptsByModuleAndUser = (moduleId: string, userId: string): TrainingAttempt[] => {
  return getTrainingAttempts().filter(attempt => attempt.moduleId === moduleId && attempt.userId === userId)
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()); // Sort newest first
};
export const getAllAttemptsByUser = (userId: string): TrainingAttempt[] => {
    return getTrainingAttempts().filter(attempt => attempt.userId === userId)
      .sort((a,b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()); // Sort newest first
}


// Invited Users (Whitelist) - REMOVED
// Functions getInvitedUsers, saveInvitedUsers, addInvitedUser, getInvitedUserByEmail, removeInvitedUserByEmail
// are no longer needed as admin invite directly creates a user.