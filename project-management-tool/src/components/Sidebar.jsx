import {
  LayoutDashboard,
  CheckSquare,
  FolderKanban,
  Users,
  Settings,
  Layers,
  LogOut,
  X,
} from 'lucide-react';
import './Sidebar.css';

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'tasks', label: 'My Tasks', icon: CheckSquare },
  { id: 'projects', label: 'Projects', icon: FolderKanban },
  { id: 'team', label: 'Team', icon: Users },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function Sidebar({
  activeNav,
  onSelectNav,
  user,
  taskCount,
  isOpen,
  onClose,
  onLogout,
}) {
  const handleSelect = (id) => {
    onSelectNav(id);
    onClose();
  };

  return (
    <>
      {isOpen && (
        <div
          className="sidebar-backdrop"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`sidebar ${isOpen ? 'sidebar--open' : ''}`}
        aria-label="Primary Navigation"
      >
        <div className="sidebar__header">
          <div className="sidebar__brand">
            <div className="sidebar__logo" aria-hidden="true">
              <Layers size={20} strokeWidth={2.2} />
            </div>
            <div>
              <span className="sidebar__title">TaskFlow</span>
              <span className="sidebar__subtitle">Workspace</span>
            </div>
          </div>

          <button
            type="button"
            className="sidebar__close-btn"
            onClick={onClose}
            aria-label="Close navigation menu"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="sidebar__nav">
          <p className="sidebar__section-label">Menu</p>
          <ul className="sidebar__list">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const isActive = activeNav === id;
              return (
                <li key={id}>
                  <button
                    type="button"
                    className={`sidebar__link ${isActive ? 'sidebar__link--active' : ''}`}
                    onClick={() => handleSelect(id)}
                    aria-current={isActive ? 'page' : undefined}
                  >
                    <Icon size={18} className="sidebar__link-icon" />
                    <span>{label}</span>
                    {id === 'tasks' && (
                      <span className="sidebar__badge">{taskCount}</span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="sidebar__footer">
          <div className="sidebar__profile">
            <div
              className="sidebar__avatar"
              style={{ backgroundColor: user.avatarColor }}
              aria-hidden="true"
            >
              {user.initials}
              <span className="sidebar__status-dot" />
            </div>
            <div className="sidebar__user-info">
              <p className="sidebar__user-name">{user.name}</p>
              <p className="sidebar__user-role">{user.email || user.role}</p>
            </div>
          </div>

          <button
            type="button"
            className="sidebar__logout-btn"
            onClick={() => {
              onClose();
              onLogout();
            }}
          >
            <LogOut size={16} />
            <span>Log out</span>
          </button>
        </div>
      </aside>
    </>
  );
}
