import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  wrapperClassName?: string;
}

const Input: React.FC<InputProps> = ({ label, id, error, className = '', wrapperClassName = '', ...props }) => {
  const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);
  return (
    <div className={`mb-4 ${wrapperClassName}`}>
      {label && (
        <label htmlFor={inputId} className="block text-sm font-medium text-brand-text-medium mb-1.5"> {/* Increased bottom margin */}
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={`w-full px-3.5 py-2.5 border border-slate-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-brand-accent/70 focus:border-brand-accent sm:text-base bg-white text-brand-text placeholder-brand-text-light ${error ? 'border-brand-danger' : ''} ${className}`}
        {...props}
      />
      {error && <p className="mt-1.5 text-xs text-brand-danger">{error}</p>}
    </div>
  );
};

export default Input;