

import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { TrainingModule, TrainingAttempt } from '../../types';
import { ROUTES, SCORE_TOTAL_MAX } from '../../constants';
import Button from '../common/Button';
import { AcademicCapIcon, ChevronRightIcon, ChevronDownIcon, ChevronUpIcon, PresentationChartLineIcon } from '@heroicons/react/24/solid';


interface TrainingItemProps {
  module: TrainingModule;
  pastAttempts: TrainingAttempt[];
}

const TrainingItem: React.FC<TrainingItemProps> = ({ module, pastAttempts }) => {
  const [showPastAttempts, setShowPastAttempts] = useState(false);

  // Sort attempts by timestamp, newest first, directly here if not already sorted by mockDb
  const sortedAttempts = pastAttempts.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  return (
    <div className="bg-brand-surface p-6 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 flex flex-col justify-between border border-slate-200/70 transform hover:scale-[1.02]">
      <div>
        <div className="flex items-center mb-4">
            <div className="p-3 bg-brand-accent/10 rounded-full mr-4">
                <AcademicCapIcon className="w-7 h-7 text-brand-accent" />
            </div>
            <h3 className="text-xl font-semibold text-brand-text leading-tight">{module.name}</h3>
        </div>
        <p className="text-sm text-brand-text-medium mb-4 h-16 overflow-hidden line-clamp-3">
            Scenario: {module.adminPrompt}
        </p>
      </div>
      <div className="mt-auto space-y-3">
        <Link to={ROUTES.TRAINING_SESSION.replace(':moduleId', module.id)} className="block">
          <Button variant="primary" className="w-full bg-brand-accent hover:bg-brand-accent-hover text-white group" rightIcon={<ChevronRightIcon className="w-5 h-5 transition-transform duration-200 group-hover:translate-x-1"/>}>
            Start Training
          </Button>
        </Link>
        {sortedAttempts && sortedAttempts.length > 0 && (
          <div>
            <Button 
              variant="ghost" 
              size="sm"
              onClick={() => setShowPastAttempts(!showPastAttempts)}
              className="w-full text-brand-text-medium hover:text-brand-accent hover:bg-brand-accent/10 transition-all text-xs"
              leftIcon={<PresentationChartLineIcon className="w-4 h-4"/>}
              rightIcon={showPastAttempts ? <ChevronUpIcon className="w-4 h-4"/> : <ChevronDownIcon className="w-4 h-4"/>}
              aria-expanded={showPastAttempts}
              aria-controls={`past-attempts-${module.id}`}
            >
              View Past Attempts ({sortedAttempts.length})
            </Button>
            {showPastAttempts && (
              <div id={`past-attempts-${module.id}`} className="mt-3 p-3 bg-brand-surface-alt rounded-md border border-slate-200 max-h-48 overflow-y-auto" role="region">
                <ul className="space-y-2">
                  {sortedAttempts.map(attempt => (
                    <li key={attempt.id} className="text-xs text-brand-text-medium p-2 bg-white rounded shadow-sm">
                      <div className="flex justify-between items-center">
                        <span>{new Date(attempt.timestamp).toLocaleDateString()} - {new Date(attempt.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        <span className="font-semibold text-brand-accent">{attempt.feedbackScores.totalScore} / {SCORE_TOTAL_MAX}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default TrainingItem;