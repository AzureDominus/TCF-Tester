import React from 'react';
import { clsx } from 'clsx';

interface LayoutProps {
  children: React.ReactNode;
  className?: string;
}

export const Layout: React.FC<LayoutProps> = ({ children, className }) => {
  return (
    <div className={clsx("min-h-screen bg-background text-white p-4 md:p-8 font-sans selection:bg-primary selection:text-black", className)}>
      <div className="max-w-4xl mx-auto">
        {children}
      </div>
    </div>
  );
};
