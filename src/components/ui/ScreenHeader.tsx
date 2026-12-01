import React from 'react';
import { Bell } from 'lucide-react';
import { IOSBackButton } from './IOSBackButton';

interface ScreenHeaderProps {
  title?: string;
  onBack?: () => void;
  leftAvatar?: React.ReactNode;
  greetingTitle?: string;
  greetingSubtitle?: string;
  unreadNotifications?: number;
  onOpenNotifications?: () => void;
  rightActions?: React.ReactNode;
  children?: React.ReactNode;
}

export const ScreenHeader: React.FC<ScreenHeaderProps> = ({
  title,
  onBack,
  leftAvatar,
  greetingTitle,
  greetingSubtitle,
  unreadNotifications = 0,
  onOpenNotifications,
  rightActions,
  children,
}) => {
  const isGreetingMode = Boolean(greetingTitle);

  return (
    <header className="bg-superficie text-texto border-b border-borda-sutil px-4 pt-[calc(1rem+env(safe-area-inset-top))] pb-4">
      <div className="flex items-center justify-between gap-3">
        {isGreetingMode ? (
          <div className="flex items-center gap-3 min-w-0 flex-1">
            {leftAvatar && <div className="shrink-0">{leftAvatar}</div>}
            <div className="min-w-0 flex-1">
              <h1 className="text-[18px] font-bold leading-tight text-petroleo truncate">
                {greetingTitle}
              </h1>
              {greetingSubtitle && (
                <p className="text-[12px] font-normal text-texto-secundario mt-0.5 truncate">
                  {greetingSubtitle}
                </p>
              )}
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-3 flex-1 min-w-0">
            {onBack && <IOSBackButton onClick={onBack} />}
            {title && (
              <h1 className="text-[18px] font-bold text-petroleo truncate">
                {title}
              </h1>
            )}
          </div>
        )}

        <div className="flex items-center gap-2 shrink-0">
          {rightActions}

          {onOpenNotifications && (
            <button
              type="button"
              onClick={onOpenNotifications}
              aria-label={`Notificações (${unreadNotifications} não lidas)`}
              className="relative w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-superficie-suave text-petroleo flex items-center justify-center border border-borda-sutil hover:bg-divisor active:scale-[0.97] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-acao"
            >
              <Bell size={22} />
              {unreadNotifications > 0 && (
                <span className="absolute top-0 right-0 min-w-[18px] h-[18px] px-1 rounded-full bg-dourado text-texto text-[10px] font-bold flex items-center justify-center nilo-numero">
                  {unreadNotifications > 9 ? '9+' : unreadNotifications}
                </span>
              )}
            </button>
          )}
        </div>
      </div>

      {children && <div className="mt-4">{children}</div>}
    </header>
  );
};
