import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'success';
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
}

export const Button: React.FC<ButtonProps> = ({ 
  children, 
  variant = 'primary', 
  size = 'md', 
  fullWidth = false, 
  className = '', 
  disabled,
  ...props 
}) => {
  const baseStyle = "font-display font-semibold transition-all duration-200 border transform active:scale-95 disabled:opacity-50 disabled:pointer-events-none";
  
  const variants = {
    primary: "bg-blue-600/20 border-blue-500 text-blue-100 hover:bg-blue-500 hover:text-white shadow-[0_0_15px_rgba(59,130,246,0.3)] hover:shadow-[0_0_25px_rgba(59,130,246,0.6)]",
    secondary: "bg-slate-800/50 border-slate-600 text-slate-300 hover:bg-slate-700 hover:border-slate-500",
    danger: "bg-red-900/20 border-red-500 text-red-100 hover:bg-red-600 hover:text-white shadow-[0_0_10px_rgba(239,68,68,0.3)]",
    success: "bg-emerald-900/20 border-emerald-500 text-emerald-100 hover:bg-emerald-600 hover:text-white shadow-[0_0_10px_rgba(16,185,129,0.3)]"
  };

  const sizes = {
    sm: "px-3 py-1 text-xs",
    md: "px-6 py-2 text-sm uppercase tracking-wider",
    lg: "px-8 py-4 text-lg uppercase tracking-widest"
  };

  const width = fullWidth ? "w-full" : "";

  return (
    <button 
      className={`${baseStyle} ${variants[variant]} ${sizes[size]} ${width} ${className}`}
      disabled={disabled}
      {...props}
    >
      {children}
    </button>
  );
};