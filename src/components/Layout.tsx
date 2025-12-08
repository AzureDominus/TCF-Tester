import React from 'react';
import { clsx } from 'clsx';
import { Navbar } from './Navbar';

interface LayoutProps {
  children: React.ReactNode;
  className?: string;
}

export const Layout: React.FC<LayoutProps> = ({ children, className }) => {
  return (
    <div className="min-h-screen bg-background text-white font-sans selection:bg-primary selection:text-black">
      <Navbar />
      <div className={clsx(
        "max-w-4xl mx-auto p-4 md:p-8",
        "pb-24 md:pb-8", // Mobile bottom nav spacing
        "md:pt-24", // Desktop top nav spacing
        className
      )}>
        {children}
      </div>
    </div>
  );
};
