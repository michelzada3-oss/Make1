
import React from 'react';

export const Logo: React.FC<{ size?: 'sm' | 'lg' }> = ({ size = 'lg' }) => {
  if (size === 'lg') {
      // Dashboard/Welcome Style: Pure elegant Typography
      return (
        <div className="flex flex-col items-center justify-center select-none">
            <h1 className="font-serif text-5xl font-bold tracking-tight text-charcoal dark:text-white transition-colors">
                MakeMatch
            </h1>
        </div>
      );
  }

  // Small/Header Style
  return (
    <div className="flex items-center gap-2 select-none">
      <div className="font-serif text-xl font-bold text-charcoal dark:text-white transition-colors">MakeMatch</div>
    </div>
  );
};
