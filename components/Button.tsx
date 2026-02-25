import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline';
  fullWidth?: boolean;
  icon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({ 
  children, 
  variant = 'primary', 
  fullWidth = false, 
  icon,
  className = '',
  ...props 
}) => {
  // REMOVED: hover:bg-black, hover:shadow-xl, hover:bg-rose-400, hover:bg-charcoal, hover:text-white
  // KEPT: active:scale-[0.98] for click feedback
  const baseStyles = "relative overflow-hidden transition-all duration-300 transform font-serif tracking-wide py-4 px-8 rounded-full flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98]";
  
  const variants = {
    primary: "bg-charcoal dark:bg-white text-white dark:text-black shadow-lg border border-transparent hover:opacity-90",
    secondary: "bg-rose-300 text-charcoal shadow-md border border-transparent font-bold hover:bg-rose-400",
    outline: "bg-transparent text-charcoal dark:text-white border-2 border-charcoal dark:border-white hover:bg-charcoal/5 dark:hover:bg-white/10",
  };

  return (
    <button 
      className={`${baseStyles} ${variants[variant]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...props}
    >
      {icon && <span className="text-xl">{icon}</span>}
      <span className="uppercase text-sm font-bold">{children}</span>
    </button>
  );
};