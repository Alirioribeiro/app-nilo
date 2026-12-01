import React from 'react';

interface SheetContainerProps {
  children: React.ReactNode;
  className?: string;
}

export const SheetContainer: React.FC<SheetContainerProps> = ({
  children,
  className = '',
}) => {
  return (
    <section
      className={`bg-sheet text-text rounded-t-[48px] -mt-5 flex-1 w-full px-5 pt-6 pb-[calc(6rem+env(safe-area-inset-bottom))] lg:px-8 lg:pt-8 lg:pb-12 overflow-y-auto ${className}`}
    >
      {children}
    </section>
  );
};
