import { useState } from 'react';
import { Mail, Shield, BellRing, Check } from 'lucide-react';
import './SecondaryViews.css';

export function TeamView({ members }) {
  return (
    <section className="panel-card" aria-labelledby="team-heading">
      <div className="panel-card__header">
        <div>
          <h2 id="team-heading" className="panel-card__title">
            Team Directory
          </h2>
          <p className="panel-card__subtitle">
            {members.length} collaborators across product, design, and engineering
          </p>
        </div>
      </div>

      <div className="team-grid">
        {members.map((member) => (
          <article key={member.id} className="team-card">
            <div className="team-card__top">
              <div
                className="team-card__avatar"
                style={{ backgroundColor: member.color }}
                aria-hidden="true"
              >
                {member.initials}
              </div>
              <div>
                <h3 className="team-card__name">{member.name}</h3>
                <p className="team-card__role">{member.role}</p>
              </div>
            </div>

            <div className="team-card__meta">
              <span className="team-card__dept">{member.department}</span>
              <span className="team-card__status">{member.status}</span>
            </div>

            <div className="team-card__footer">
              <span>{member.activeTasks} active tasks</span>
              <span className="team-card__contact">
                <Mail size={13} />
                Message
              </span>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

export function SettingsView({ user }) {
  const [workspaceName, setWorkspaceName] = useState('TaskFlow Product Studio');
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [weeklyDigest, setWeeklyDigest] = useState(true);
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSave = (event) => {
    event.preventDefault();
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  return (
    <section className="panel-card" aria-labelledby="settings-heading">
      <div className="panel-card__header">
        <div>
          <h2 id="settings-heading" className="panel-card__title">
            Workspace Settings
          </h2>
          <p className="panel-card__subtitle">
            Manage preferences for your local frontend prototype
          </p>
        </div>
      </div>

      <form className="settings-form" onSubmit={handleSave}>
        <div className="settings-group">
          <div className="settings-group__icon">
            <Shield size={18} />
          </div>
          <div className="settings-group__body">
            <h3 className="settings-group__title">Profile & Workspace</h3>
            <div className="settings-fields">
              <div className="form-field">
                <label htmlFor="settings-name" className="form-label">
                  Account Holder
                </label>
                <input
                  id="settings-name"
                  type="text"
                  className="form-input"
                  defaultValue={user.name}
                />
              </div>
              <div className="form-field">
                <label htmlFor="settings-workspace" className="form-label">
                  Workspace Name
                </label>
                <input
                  id="settings-workspace"
                  type="text"
                  className="form-input"
                  value={workspaceName}
                  onChange={(e) => setWorkspaceName(e.target.value)}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="settings-group">
          <div className="settings-group__icon">
            <BellRing size={18} />
          </div>
          <div className="settings-group__body">
            <h3 className="settings-group__title">Notifications</h3>
            <label className="toggle-row">
              <input
                type="checkbox"
                checked={emailAlerts}
                onChange={(e) => setEmailAlerts(e.target.checked)}
              />
              <span>Notify me when tasks change status or approach due dates</span>
            </label>
            <label className="toggle-row">
              <input
                type="checkbox"
                checked={weeklyDigest}
                onChange={(e) => setWeeklyDigest(e.target.checked)}
              />
              <span>Send weekly project progress summary</span>
            </label>
          </div>
        </div>

        <div className="settings-actions">
          {savedNotice && (
            <span className="settings-saved">
              <Check size={15} />
              Preferences updated locally
            </span>
          )}
          <button type="submit" className="btn-primary">
            Save Preferences
          </button>
        </div>
      </form>
    </section>
  );
}
