import { useState, useRef, useEffect } from 'react';
import { Search, Bell, Plus, Menu, X, CheckCheck, LogOut } from 'lucide-react';
import './Header.css';

export default function Header({
  searchQuery,
  onSearchChange,
  onOpenCreateModal,
  onOpenMobileMenu,
  notifications,
  onMarkAllRead,
  onLogout,
}) {
  const [showNotifications, setShowNotifications] = useState(false);
  const notifRef = useRef(null);

  const unreadCount = notifications.filter((item) => item.unread).length;

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header className="top-header">
      <div className="top-header__left">
        <button
          type="button"
          className="top-header__menu-btn"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
        >
          <Menu size={20} />
        </button>

        <div>
          <h1 className="top-header__title">Good morning, Welcome to TaskFlow</h1>
          <p className="top-header__subtitle">
            Track active sprints, manage priorities, and keep projects moving forward.
          </p>
        </div>
      </div>

      <div className="top-header__actions">
        <div className="search-box">
          <Search size={16} className="search-box__icon" aria-hidden="true" />
          <input
            type="search"
            className="search-box__input"
            placeholder="Search tasks or projects..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            aria-label="Search tasks or projects"
          />
          {searchQuery && (
            <button
              type="button"
              className="search-box__clear"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="notif-wrapper" ref={notifRef}>
          <button
            type="button"
            className="icon-btn"
            onClick={() => setShowNotifications((prev) => !prev)}
            aria-label="Notifications"
            aria-expanded={showNotifications}
          >
            <Bell size={18} />
            {unreadCount > 0 && (
              <span className="icon-btn__badge">{unreadCount}</span>
            )}
          </button>

          {showNotifications && (
            <div className="notif-popover" role="region" aria-label="Recent notifications">
              <div className="notif-popover__header">
                <span className="notif-popover__title">Notifications</span>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    className="notif-popover__mark-read"
                    onClick={onMarkAllRead}
                  >
                    <CheckCheck size={14} />
                    Mark all read
                  </button>
                )}
              </div>
              <ul className="notif-popover__list">
                {notifications.length === 0 ? (
                  <li className="notif-popover__item">
                    <p className="notif-popover__text">No notifications yet.</p>
                  </li>
                ) : (
                  notifications.map((item) => (
                    <li
                      key={item.id}
                      className={`notif-popover__item ${item.unread ? 'notif-popover__item--unread' : ''}`}
                    >
                      <p className="notif-popover__text">{item.title}</p>
                      <span className="notif-popover__time">{item.time}</span>
                    </li>
                  ))
                )}
              </ul>
            </div>
          )}
        </div>

        <button
          type="button"
          className="btn-primary"
          onClick={onOpenCreateModal}
        >
          <Plus size={16} strokeWidth={2.3} />
          <span>Create Task</span>
        </button>

        {onLogout && (
          <button
            type="button"
            className="icon-btn"
            onClick={onLogout}
            aria-label="Log out"
            title="Log out"
          >
            <LogOut size={17} />
          </button>
        )}
      </div>
    </header>
  );
}
