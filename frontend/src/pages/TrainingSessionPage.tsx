

import React, { useState, useEffect } from 'react';
import { useParams, Navigate, useNavigate } from 'react-router-dom';
import { TrainingModule, UploadedFile } from '../types';
import * as mockDb from '../services/mockDbService';
import { VoiceInteractionUI } from '../components/training/VoiceInteractionUI'; // Changed import
import { ROUTES } from '../constants';
import LoadingSpinner from '../components/common/LoadingSpinner';
import Button from '../components/common/Button'; // For back button
import { ArrowLeftIcon } from '@heroicons/react/24/outline';


const TrainingSessionPage: React.FC = () => {
  const { moduleId } = useParams<{ moduleId: string }>();
  const navigate = useNavigate();
  const [trainingModule, setTrainingModule] = useState<TrainingModule | null | undefined>(undefined);
  const [documentFile, setDocumentFile] = useState<UploadedFile | null | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setIsLoading(true);
    setError(null);

    if (moduleId) {
      const module = mockDb.getTrainingModuleById(moduleId);

      if (module) {
        setTrainingModule(module);
        const file = mockDb.getUploadedFileById(module.fileId);
        if (file) {
          setDocumentFile(file);
        } else {
          setError(`Content file (ID: ${module.fileId}) for training module "${module.name}" not found. This module cannot be started.`);
          setDocumentFile(null); 
        }
      } else {
        setError(`Training module (ID: ${moduleId}) not found. It may have been removed or the link is incorrect.`);
        setTrainingModule(null); 
        setDocumentFile(null);   
      }
    } else {
        setError("No training module ID specified in the URL.");
        setTrainingModule(null); 
        setDocumentFile(null);   
    }
    setIsLoading(false);
  }, [moduleId]);

  if (isLoading) { 
    return (
        <div className="flex flex-col justify-center items-center h-screen bg-brand-base">
            <LoadingSpinner size="lg" color="text-brand-accent"/>
            <p className="mt-4 text-brand-text-medium">Loading training session...</p>
        </div>
    );
  }

  if (error || !trainingModule || !documentFile) {
    return (
      <div className="container mx-auto p-8 text-center flex flex-col items-center justify-center min-h-[calc(100vh-8rem)] bg-brand-base">
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-16 h-16 text-brand-danger mb-4">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
        </svg>
        <h2 className="text-2xl font-semibold text-brand-danger mb-3">Error Loading Training Session</h2>
        <p className="text-brand-text-medium mb-6 max-w-lg">{error || "The training module or its associated content file could not be loaded. Please ensure it's configured correctly."}</p>
        <Button onClick={() => navigate(ROUTES.MEMBER_DASHBOARD)} variant="secondary" leftIcon={<ArrowLeftIcon className="w-5 h-5"/>}>
          Back to Dashboard
        </Button>
      </div>
    );
  }
  
  return (
    // This outer div now provides the overall page background
    <div className="w-full min-h-screen bg-brand-base flex items-center justify-center py-4 md:py-8 px-2 sm:px-4"> 
       {/* VoiceInteractionUI will have its own bg-brand-surface for the "modal" effect */}
       <VoiceInteractionUI trainingModule={trainingModule} documentFile={documentFile} />
    </div>
  );
};

export default TrainingSessionPage;