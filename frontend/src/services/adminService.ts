import { User, TrainingModule, UploadedFile } from '../types';
import { userApi, trainingApi, fileApi, companyApi } from './api';

// User management
export const inviteMember = async (email: string): Promise<User> => {
  return userApi.createMember(email);
};

export const getAllMembers = async (): Promise<User[]> => {
  const users = await userApi.getUsersByCompany();
  return users.filter((user: User) => user.role === 'MEMBER');
};

export const assignTrainingToUser = async (userId: string, trainingIds: string[]): Promise<User> => {
  return userApi.updateUser(userId, { assignedTrainingIds: trainingIds });
};

// Training module management
export const createTrainingModule = async (moduleData: Partial<TrainingModule>): Promise<TrainingModule> => {
  return trainingApi.createModule(moduleData);
};

export const getAdminTrainingModules = async (): Promise<TrainingModule[]> => {
  return trainingApi.getModulesByAdmin();
};

export const updateTrainingModule = async (moduleId: string, updates: Partial<TrainingModule>): Promise<TrainingModule> => {
  return trainingApi.updateModule(moduleId, updates);
};

export const deleteTrainingModule = async (moduleId: string): Promise<void> => {
  return trainingApi.deleteModule(moduleId);
};

// File management
export const uploadFile = async (file: File): Promise<UploadedFile> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const content = e.target?.result as string;
        const uploadedFile = await fileApi.upload(file.name, content, file.type);
        resolve(uploadedFile);
      } catch (error) {
        reject(error);
      }
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

export const getAdminFiles = async (): Promise<UploadedFile[]> => {
  return fileApi.getByAdmin();
};

export const deleteFile = async (fileId: string): Promise<void> => {
  return fileApi.delete(fileId);
};

// Company management
export const getCompanyInfo = async (): Promise<any> => {
  const user = await userApi.getMe();
  if (user.companyId) {
    return companyApi.getById(user.companyId);
  }
  return null;
};