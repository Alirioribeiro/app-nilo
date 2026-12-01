import React from 'react';

export interface IOSTabItem<T extends string = string> {
  id: T;
  label: string;
  Icon: React.ComponentType<{ size?: number; className?: string }>;
}

export interface IOSTabsProps<T extends string = string> {
  tabs: IOSTabItem<T>[];
  activeTab: T;
  onChangeTab: (id: T) => void;
  className?: string;
  ariaLabel?: string;
}

export function IOSTabs<T extends string = string>({
  tabs,
  activeTab,
  onChangeTab,
  className = '',
  ariaLabel = 'Abas de navegação',
}: IOSTabsProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`flex items-center gap-2 overflow-x-auto no-scrollbar scroll-smooth py-1 px-1 -mx-1 select-none ${className}`}
    >
      {tabs.map(({ id, label, Icon }) => {
        const isActive = activeTab === id;
        return (
          <button
            key={id}
            role="tab"
            aria-selected={isActive}
            aria-label={label}
            title={label}
            type="button"
            onClick={() => onChangeTab(id)}
            className={`min-h-[44px] shrink-0 rounded-full font-bold text-xs flex items-center justify-center gap-2 transition-all duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-acao ${
              isActive
                ? 'h-11 px-4 bg-petroleo text-superficie'
                : 'h-11 px-3.5 bg-superficie-suave text-texto hover:bg-divisor'
            }`}
          >
            <Icon size={20} className="shrink-0" />
            <span className="whitespace-nowrap tracking-tight">{label}</span>
          </button>
        );
      })}
    </div>
  );
}
