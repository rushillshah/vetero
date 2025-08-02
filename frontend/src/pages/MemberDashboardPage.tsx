

import React, { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import { TrainingModule, TrainingAttempt } from '../../types';
import * as mockDb from '../services/mockDbService';
import TrainingItem from '../components/member/TrainingItem';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { APP_NAME } from '../constants';
import { DocumentMagnifyingGlassIcon } from '@heroicons/react/24/outline'; // Updated icon

const MemberDashboardPage: React.FC = () => {
  const { currentUser } = useAuth();
  const [assignedTrainings, setAssignedTrainings] = useState<TrainingModule[]>([]);
  const [allUserAttempts, setAllUserAttempts] = useState<TrainingAttempt[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (currentUser) {
      setIsLoading(true);
      if (currentUser.assignedTrainingIds) {
        const modules = mockDb.getModulesByIds(currentUser.assignedTrainingIds);
        setAssignedTrainings(modules);
      } else {
        setAssignedTrainings([]);
      }
      // Fetch all attempts for the user, mockDbService already sorts them newest first
      const attempts = mockDb.getAllAttemptsByUser(currentUser.id); 
      setAllUserAttempts(attempts);
      setIsLoading(false);
    } else { 
      setAssignedTrainings([]);
      setAllUserAttempts([]);
      setIsLoading(false); 
    }
  }, [currentUser]);

  if (isLoading) {
    return (
      <div className="container mx-auto p-8 text-center flex flex-col justify-center items-center min-h-[calc(100vh-4.5rem)]">
        <LoadingSpinner size="lg" color="text-brand-accent" />
        <p className="mt-4 text-lg text-brand-text-medium">Loading your training modules...</p>
      </div>
    );
  }

  if (!currentUser) {
    return <p className="container mx-auto p-8 text-center text-lg text-brand-text-medium">Please log in to see your dashboard.</p>;
  }

  return (
    <div className="container mx-auto p-4 md:p-8 min-h-[calc(100vh-4.5rem)]">
      <header className="mb-8 md:mb-10">
        <h1 className="text-4xl md:text-5xl font-bold text-brand-text">Your Training Dashboard</h1>
        <p className="text-lg text-brand-text-medium mt-1.5">
          Welcome to {APP_NAME}, {currentUser.email.split('@')[0]}! Here are your assigned training modules.
        </p>
      </header>

      {assignedTrainings.length > 0 ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
          {assignedTrainings.map(module => {
            // Filter attempts for the current module. getAllAttemptsByUser already sorted them.
            const attemptsForModule = allUserAttempts.filter(attempt => attempt.moduleId === module.id);
            return <TrainingItem key={module.id} module={module} pastAttempts={attemptsForModule} />;
          })}
        </div>
      ) : (
        <div className="text-center py-12 md:py-16 bg-brand-surface rounded-xl shadow-lg border border-slate-200/70">
          <DocumentMagnifyingGlassIcon className="w-20 h-20 text-brand-accent/50 mx-auto mb-6" />
          <h2 className="text-2xl font-semibold text-brand-text mb-3">No Trainings Assigned Yet</h2>
          <p className="text-brand-text-medium max-w-md mx-auto">
            Your admin will assign training modules to you soon. Please check back later, or contact your administrator if you believe this is an error.
          </p>
        </div>
      )}
    </div>
  );
};

export default MemberDashboardPage;