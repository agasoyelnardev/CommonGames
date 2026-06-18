import React from 'react';

interface ConsoleWrapperProps {
  children: React.ReactNode;
}

export default function ConsoleWrapper({
  children,
}: ConsoleWrapperProps) {
  return (
    <div className="w-full min-h-screen bg-[#050507] md:p-6 flex items-center justify-center font-sans">
      {/* Immersive Responsive Console Style Body with subtle Indigo Glow */}
      <div 
        id="gaming-console-frame"
        className="relative w-full h-screen md:h-[86vh] md:max-w-5xl bg-[#0c0c0e] md:rounded-3xl md:border md:border-white/5 md:shadow-[0_0_80px_rgba(79,70,229,0.15)] flex flex-col overflow-hidden transition-all duration-300"
      >
        {/* Console Screen Viewport, taking up the entire container */}
        <div className="relative flex-1 bg-[#0c0c0e] overflow-hidden flex flex-col p-2.5 md:p-5 select-none animate-fade-in">
          {children}
        </div>
      </div>
    </div>
  );
}
