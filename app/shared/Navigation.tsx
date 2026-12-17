import {
  BookOpen,
  ChevronRight,
  CircleHelp,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Sparkles,
  TrendingUp,
  ShieldCheck,
} from 'lucide-react';
import { accounts, type Role } from '../access';
export const names: Record<string, string> = {
  dashboard: 'Overview',
  courses: 'My courses',
  assignments: 'Assignments',
  feedback: 'Feedback',
  practice: 'Practice',
  progress: 'My progress',
  admin: 'Administration',
  help: 'About LearnLens',
};
type NavigationProps = {
  role: Role;
  page: string;
  menu: boolean;
  initials: string;
  busy: boolean;
  logout: () => void;
};
const teacherLabels: Record<string, string> = {
  courses: 'My classes',
  feedback: 'Review submissions',
  progress: 'Class progress',
};
export function Sidebar({
  role,
  page,
  menu,
  initials,
  busy,
  logout,
  go,
  feedbackCount,
  username,
  live,
}: NavigationProps & {
  go: (page: string) => void;
  feedbackCount: number;
  username: string;
  live: boolean;
}) {
  const teacher = role === 'teacher';
  const nav: any = [
    ['dashboard', LayoutDashboard],
    ['courses', BookOpen],
    ['assignments', FileText],
    ['feedback', MessageSquare],
    ['practice', Sparkles],
    ['progress', TrendingUp],
  ];
  if (role === 'admin') nav.splice(0, nav.length, ['admin', ShieldCheck]);
  return (
    <aside className={'sidebar ' + (menu ? 'open' : '')}>
      <a className="brand" href="#dashboard">
        <span className="brand-mark">
          <BookOpen size={23} />
        </span>
        LearnLens<span className="brand-dot">.</span>
      </a>
      <div className="workspace-label">YOUR LEARNING SPACE</div>
      <nav aria-label="Main navigation">
        {nav.map(([key, Icon]: [string, any]) => (
          <button
            key={key}
            className={
              page === key || (key === 'admin' && page !== 'help') ? 'nav-item active' : 'nav-item'
            }
            onClick={() => go(key)}
          >
            <Icon size={20} />
            <span>{teacher ? teacherLabels[key] || names[key] : names[key]}</span>
            {key === 'feedback' && feedbackCount > 0 && (
              <span className="nav-count">{feedbackCount}</span>
            )}
          </button>
        ))}
      </nav>
      <div className="sidebar-bottom">
        <div className="growth-note">
          <span className="little-spark">
            <Sparkles size={20} />
          </span>
          <strong>Small steps. Real progress.</strong>
          <p>A little practice today goes a long way tomorrow.</p>
        </div>
        <button className="nav-item" onClick={() => go('help')}>
          <CircleHelp size={19} />
          Help & project scope
        </button>
        <button className="nav-item" disabled={busy} onClick={logout}>
          <LogOut size={18} />
          Sign out
        </button>
        <div className="profile">
          <span className="avatar">{initials}</span>
          <div>
            <strong>{username}</strong>
            <small>
              {teacher ? 'Teacher' : role === 'admin' ? 'Administrator' : 'Student'} ·{' '}
              {live ? 'Live classroom' : 'Demo account'}
            </small>
          </div>
        </div>
      </div>
    </aside>
  );
}
export function Topbar({
  role,
  page,
  menu,
  initials,
  busy,
  logout,
  setMenu,
}: NavigationProps & { setMenu: (open: boolean) => void }) {
  const teacher = role === 'teacher';
  return (
    <header className="topbar">
      <div className="breadcrumb">
        <button
          className="icon-button mobile-menu"
          onClick={() => setMenu(!menu)}
          aria-label="Toggle navigation"
        >
          <Menu />
        </button>
        <span>Workspace</span>
        <ChevronRight size={14} />
        <strong>
          {teacher
            ? ({ feedback: 'Review submissions', progress: 'Class progress' } as any)[page] ||
              names[page]
            : names[page]}
        </strong>
      </div>
      <div className="top-actions">
        <span className="badge teal">{accounts[role].name}</span>
        <span className="avatar small">{initials}</span>
        <button className="text-button" disabled={busy} onClick={logout}>
          <LogOut size={16} />
          Sign out
        </button>
      </div>
    </header>
  );
}
