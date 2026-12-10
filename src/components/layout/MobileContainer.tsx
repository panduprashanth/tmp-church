import React from 'react';

interface MobileContainerProps {
  children: React.ReactNode;
}

export const MobileContainer: React.FC<MobileContainerProps> = ({ children }) => {
  return (
    <div className="w-full min-h-screen min-h-[100dvh] flex items-center justify-center bg-slate-950 sm:p-4">
      <div className="w-full max-w-md h-[100dvh] sm:h-[90vh] sm:max-h-[920px] bg-slate-900 sm:rounded-3xl shadow-2xl sm:border sm:border-slate-800 flex flex-col overflow-hidden relative">
        {children}
      </div>
    </div>
  );
};
