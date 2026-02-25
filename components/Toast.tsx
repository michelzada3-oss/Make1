
import React, { useEffect } from 'react';

interface ToastProps {
  message: string;
  type?: 'success' | 'error' | 'info';
  onClose: () => void;
  duration?: number;
}

export const Toast: React.FC<ToastProps> = ({ message, type = 'success', onClose, duration = 3000 }) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose();
    }, duration);
    return () => clearTimeout(timer);
  }, [duration, onClose]);

  const bgColors = {
    success: 'bg-charcoal dark:bg-white text-white dark:text-black shadow-rose-500/20',
    error: 'bg-red-500 text-white shadow-red-500/20',
    info: 'bg-blue-500 text-white shadow-blue-500/20'
  };

  return (
    <div className={`fixed top-4 mt-[env(safe-area-inset-top)] left-0 right-0 mx-auto z-[100] w-[90%] max-w-md px-6 py-4 rounded-2xl shadow-2xl flex items-start gap-4 animate-fade-in-up ${bgColors[type]}`}>
      <div className="shrink-0 mt-0.5">
        {type === 'success' && (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
        )}
        {type === 'error' && (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
        )}
        {type === 'info' && (
             <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
        )}
      </div>
      <span className="text-sm font-bold tracking-wide leading-snug break-words">{message}</span>
    </div>
  );
};
