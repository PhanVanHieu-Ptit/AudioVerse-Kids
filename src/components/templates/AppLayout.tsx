import { Suspense, useEffect } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Icon } from '@/components/atoms/Icon';
import { RouteLoadingState } from '@/app/RouteLoadingState';
import { PwaStatus } from '@/components/organisms/PwaStatus';
import { NetworkStatus } from '@/components/organisms/NetworkStatus';
import { ActivityNavigationGuard } from '@/components/organisms/ActivityNavigationGuard';
import { activityStore } from '@/stores/activityStore';
import { RouteContentBoundary } from '@/app/RouteContentBoundary';
import { discoverySections, sections } from '@/content/sections';
import { LiveAnnouncer } from '@/accessibility/LiveAnnouncer';
import { GuidanceStatus } from '@/accessibility/GuidanceStatus';
import { useStore } from 'zustand';
import { storageSession } from '@/lib/storage/storageSession';
import { captureInstallPrompt } from '@/lib/offline/install';

export function AppLayout() {
  const mode = useStore(storageSession, (state) => state.mode);
  useEffect(captureInstallPrompt, []);
  useEffect(() => {
    void activityStore.getState().initialize();
  }, []);
  return (
    <div className="app-layout">
      <a className="skip-link" href="#main-content">
        Bỏ qua điều hướng, đến nội dung chính
      </a>
      <aside className="sidebar">
        <Link to="/" className="brand">
          <span className="brand-symbol">
            <Icon name="sound" />
          </span>
          <span>
            AudioVerse <strong>Kids</strong>
            <small>Thế Giới Âm Thanh</small>
          </span>
        </Link>
        <nav aria-label="Điều hướng chính" className="main-nav">
          <NavLink to="/" end>
            <Icon name="home" />
            Khám phá
          </NavLink>
          {discoverySections.map((section) => (
            <NavLink key={section.id} to={section.path}>
              <Icon name={section.icon} />
              {section.title}
            </NavLink>
          ))}
          <div className="nav-divider" />
          <NavLink to={sections.teacher.path}>
            <Icon name="teacher" />
            {sections.teacher.title}
          </NavLink>
          <NavLink to="/settings">
            <Icon name="settings" />
            Cài đặt
          </NavLink>
          <NavLink to="/help">Trợ giúp bàn phím</NavLink>
          <NavLink to="/design-system">
            <Icon name="palette" />
            Design System
          </NavLink>
        </nav>
        <div className="sidebar-note">
          <Icon name="sound" />
          <p>
            Một thế giới rộng mở.
            <br />
            Bằng cách lắng nghe.
          </p>
        </div>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <span>Cùng nghe. Cùng học. Cùng lớn.</span>
          <span className="privacy-note">
            <Icon name="shield" />
            {mode === 'guest'
              ? 'Chế độ khách · Chỉ giữ trong phiên này'
              : 'Không cần tài khoản'}
          </span>
        </header>
        <main id="main-content" tabIndex={-1}>
          <RouteContent />
        </main>
        <GuidanceStatus />
        <NetworkStatus />
        <PwaStatus />
        <footer className="footer">
          <span>AudioVerse Kids · Dành cho mọi cách khám phá</span>
          <Link to="/settings">Tùy chỉnh khả năng tiếp cận</Link>
        </footer>
      </div>
      <ActivityNavigationGuard />
      <LiveAnnouncer />
    </div>
  );
}

function RouteContent() {
  const { pathname } = useLocation();
  const generation = useStore(storageSession, (state) => state.generation);
  // Remount the boundary when navigating away from a failed lazy chunk.
  return (
    <RouteContentBoundary
      key={`${pathname}:${pathname === '/settings' ? '' : generation}`}
    >
      <Suspense fallback={<RouteLoadingState />}>
        <Outlet />
      </Suspense>
    </RouteContentBoundary>
  );
}
