import {Home, PlusCircle, UserCircle2} from 'lucide-react';
import type {AppRoute, ChannelProfile} from '../types/youtube';
import {BrandMark, ShortsFilledIcon, ShortsOutlineIcon} from './BrandMark';
import {MediaImage} from './MediaImage';

interface NavigationProps {
  route: AppRoute;
  activeChannel: ChannelProfile;
  savedChannelsCount: number;
  onNavigate: (route: AppRoute) => void;
}

export function BottomNav({route, activeChannel, onNavigate}: NavigationProps) {
  const isHome = route.page === 'home';
  const isShorts = route.page === 'shorts';
  const isImport = route.page === 'import';
  const isProfile = route.page === 'profile' || route.page === 'channel';

  return (
    <nav
      aria-label="Primary mobile navigation"
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#e5e5e5] bg-white/95 backdrop-blur-sm md:hidden pb-safe"
    >
      <div className="grid grid-cols-4 h-[58px] items-center">
        <button
          type="button"
          onClick={() => onNavigate({page: 'home'})}
          className="flex flex-col items-center justify-center gap-0.5 min-h-[44px] text-[#0f0f0f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f0f0f]/20"
          aria-label="Home"
          aria-current={isHome ? 'page' : undefined}
        >
          <Home
            className="w-[23px] h-[23px]"
            strokeWidth={isHome ? 2.4 : 1.75}
            fill={isHome ? '#0f0f0f' : 'none'}
          />
          <span className={`text-[10px] leading-none ${isHome ? 'font-semibold' : 'font-medium text-[#606060]'}`}>
            Home
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate({page: 'shorts'})}
          className="flex flex-col items-center justify-center gap-0.5 min-h-[44px] text-[#0f0f0f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f0f0f]/20"
          aria-label="Shorts"
          aria-current={isShorts ? 'page' : undefined}
        >
          {isShorts ? (
            <ShortsFilledIcon className="w-[23px] h-[23px]" />
          ) : (
            <ShortsOutlineIcon className="w-[23px] h-[23px]" />
          )}
          <span className={`text-[10px] leading-none ${isShorts ? 'font-semibold' : 'font-medium text-[#606060]'}`}>
            Shorts
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate({page: 'import'})}
          className="flex flex-col items-center justify-center gap-0.5 min-h-[44px] text-[#0f0f0f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f0f0f]/20"
          aria-label="Create and import channel"
          aria-current={isImport ? 'page' : undefined}
        >
          <PlusCircle
            className="w-[27px] h-[27px]"
            strokeWidth={isImport ? 2.3 : 1.65}
          />
          <span className={`text-[10px] leading-none ${isImport ? 'font-semibold' : 'font-medium text-[#606060]'}`}>
            Create
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate({page: 'profile'})}
          className="flex flex-col items-center justify-center gap-0.5 min-h-[44px] text-[#0f0f0f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f0f0f]/20"
          aria-label="Profile"
          aria-current={isProfile ? 'page' : undefined}
        >
          {activeChannel?.avatar ? (
            <span
              className={`w-[25px] h-[25px] rounded-full overflow-hidden flex items-center justify-center ${
                isProfile ? 'ring-2 ring-[#0f0f0f] ring-offset-1' : 'ring-1 ring-[#e5e5e5]'
              }`}
            >
              <MediaImage
                src={activeChannel.avatar}
                alt={activeChannel.title}
                variant="avatar"
                fallbackLabel={activeChannel.title}
                className="w-full h-full object-cover"
              />
            </span>
          ) : (
            <UserCircle2 className="w-[24px] h-[24px]" strokeWidth={isProfile ? 2.2 : 1.75} />
          )}
          <span className={`text-[10px] leading-none ${isProfile ? 'font-semibold' : 'font-medium text-[#606060]'}`}>
            Profile
          </span>
        </button>
      </div>
    </nav>
  );
}

export function DesktopSidebar({
  route,
  activeChannel,
  savedChannelsCount,
  onNavigate,
}: NavigationProps) {
  const items: Array<{
    key: string;
    label: string;
    active: boolean;
    onClick: () => void;
    icon: React.ReactNode;
  }> = [
    {
      key: 'home',
      label: 'Home',
      active: route.page === 'home',
      onClick: () => onNavigate({page: 'home'}),
      icon: (
        <Home
          className="w-5 h-5"
          strokeWidth={route.page === 'home' ? 2.3 : 1.75}
          fill={route.page === 'home' ? '#0f0f0f' : 'none'}
        />
      ),
    },
    {
      key: 'shorts',
      label: 'Shorts',
      active: route.page === 'shorts',
      onClick: () => onNavigate({page: 'shorts'}),
      icon:
        route.page === 'shorts' ? (
          <ShortsFilledIcon className="w-5 h-5" />
        ) : (
          <ShortsOutlineIcon className="w-5 h-5" />
        ),
    },
    {
      key: 'import',
      label: 'Import Channel',
      active: route.page === 'import',
      onClick: () => onNavigate({page: 'import'}),
      icon: (
        <PlusCircle
          className="w-5 h-5"
          strokeWidth={route.page === 'import' ? 2.3 : 1.75}
        />
      ),
    },
    {
      key: 'profile',
      label: 'Account & Library',
      active: route.page === 'profile',
      onClick: () => onNavigate({page: 'profile'}),
      icon: (
        <span className="w-5 h-5 rounded-full overflow-hidden shrink-0 ring-1 ring-[#e5e5e5]">
          <MediaImage
            src={activeChannel.avatar}
            alt={activeChannel.title}
            variant="avatar"
            fallbackLabel={activeChannel.title}
            className="w-full h-full object-cover"
          />
        </span>
      ),
    },
  ];

  return (
    <aside
      aria-label="Desktop navigation"
      className="hidden md:flex md:flex-col md:fixed md:inset-y-0 md:left-0 md:w-[236px] bg-white border-r border-[#e5e5e5] z-30 px-3 py-4"
    >
      <button
        type="button"
        onClick={() => onNavigate({page: 'home'})}
        className="flex items-center px-3 py-2 mb-4 text-left rounded-xl hover:bg-[#f2f2f2] transition-colors"
      >
        <BrandMark />
      </button>

      <div className="flex flex-col gap-1">
        {items.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={item.onClick}
            className={`flex items-center gap-3.5 px-3 py-2.5 rounded-xl text-[14px] transition-colors whitespace-nowrap ${
              item.active
                ? 'bg-[#f2f2f2] text-[#0f0f0f] font-semibold'
                : 'text-[#0f0f0f] font-medium hover:bg-[#f2f2f2]/70'
            }`}
            aria-current={item.active ? 'page' : undefined}
          >
            {item.icon}
            <span className="truncate">{item.label}</span>
          </button>
        ))}
      </div>

      <div className="mt-6 pt-5 border-t border-[#e5e5e5] px-2">
        <button
          type="button"
          onClick={() => onNavigate({page: 'channel', channelId: activeChannel.id})}
          className="w-full flex items-center gap-3 p-2 rounded-xl hover:bg-[#f2f2f2] transition-colors text-left"
        >
          <span className="w-9 h-9 rounded-full overflow-hidden shrink-0 ring-1 ring-[#e5e5e5]">
            <MediaImage
              src={activeChannel.avatar}
              alt={activeChannel.title}
              variant="avatar"
              fallbackLabel={activeChannel.title}
              className="w-full h-full object-cover"
            />
          </span>
          <div className="min-w-0">
            <p className="text-[13px] font-semibold text-[#0f0f0f] truncate">
              {activeChannel.title}
            </p>
            <p className="text-[11px] text-[#606060] truncate">
              {savedChannelsCount} saved channel{savedChannelsCount === 1 ? '' : 's'}
            </p>
          </div>
        </button>
      </div>

      <div className="mt-auto px-3 pt-4 border-t border-[#e5e5e5] text-[11px] leading-relaxed text-[#606060]">
        Independent viewer for publicly available YouTube channel information.
      </div>
    </aside>
  );
}
