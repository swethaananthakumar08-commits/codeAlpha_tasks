import { useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Flag,
  Pencil,
  Plus,
  Shield,
  Trash2,
  UserPlus,
  Users,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import {
  TASK_STATUSES,
  formatShortDate,
  getPriorityModifier,
  getStatusModifier,
} from '../utils/formatters';
import './ProjectDetails.css';

function getProjectStatusClass(status) {
  switch (status) {
    case 'On Track':
      return 'on-track';
    case 'In Review':
      return 'in-review';
    case 'At Risk':
      return 'at-risk';
    case 'Completed':
      return 'completed';
    default:
      return 'on-track';
  }
}

export default function ProjectDetails({
  details,
  isLoading,
  error,
  onBack,
  onRetry,
  onUpdateProject,
  onDeleteProject,
  onAddMember,
  onRemoveMember,
  onTaskStatusChange,
  onDeleteTask,
  onAddTaskToProject,
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editError, setEditError] = useState('');
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

  const [memberEmail, setMemberEmail] = useState('');
  const [memberRole, setMemberRole] = useState('member');
  const [memberError, setMemberError] = useState('');
  const [isAddingMember, setIsAddingMember] = useState(false);
  const [removingMemberId, setRemovingMemberId] = useState(null);

  if (isLoading && !details) {
    return (
      <section className="panel-card project-details-loading" role="status">
        <Loader2 size={22} className="auth-spinner" />
        <span>Loading project details...</span>
      </section>
    );
  }

  if (error && !details) {
    return (
      <section className="panel-card">
        <button type="button" className="btn-secondary" onClick={onBack}>
          <ArrowLeft size={15} />
          <span>Back</span>
        </button>
        <div className="project-details-alert" role="alert">
          <AlertCircle size={16} />
          <span>{error}</span>
          {onRetry && (
            <button type="button" className="btn-secondary" onClick={onRetry}>
              Retry
            </button>
          )}
        </div>
      </section>
    );
  }

  if (!details?.project) return null;

  const { project, tasks = [], members = [] } = details;
  const canEdit = project.currentUserRole === 'owner' || project.currentUserRole === 'admin';
  const canDelete = project.currentUserRole === 'owner';
  const canManageMembers = canEdit;

  const startEditing = () => {
    setEditName(project.name);
    setEditDesc(project.description || '');
    setEditError('');
    setIsEditing(true);
  };

  const handleSaveEdit = async (event) => {
    event.preventDefault();
    const trimmed = editName.trim();
    if (!trimmed) {
      setEditError('Project name is required.');
      return;
    }

    setEditError('');
    setIsSavingEdit(true);
    try {
      await onUpdateProject(project.id, {
        name: trimmed,
        description: editDesc.trim(),
      });
      setIsEditing(false);
    } catch (err) {
      setEditError(err?.message || 'Unable to update project.');
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleConfirmDelete = async () => {
    setDeleteError('');
    setIsDeleting(true);
    try {
      await onDeleteProject(project.id);
    } catch (err) {
      setDeleteError(err?.message || 'Unable to delete project.');
      setIsDeleting(false);
    }
  };

  const handleAddMemberSubmit = async (event) => {
    event.preventDefault();
    const trimmedEmail = memberEmail.trim();
    if (!trimmedEmail) {
      setMemberError('Please enter a user email address.');
      return;
    }

    setMemberError('');
    setIsAddingMember(true);
    try {
      await onAddMember(project.id, { email: trimmedEmail, role: memberRole });
      setMemberEmail('');
      setMemberRole('member');
    } catch (err) {
      setMemberError(err?.message || 'Unable to add member.');
    } finally {
      setIsAddingMember(false);
    }
  };

  const handleRemoveMemberClick = async (userId) => {
    setMemberError('');
    setRemovingMemberId(userId);
    try {
      await onRemoveMember(project.id, userId);
    } catch (err) {
      setMemberError(err?.message || 'Unable to remove member.');
    } finally {
      setRemovingMemberId(null);
    }
  };

  return (
    <div className="project-details">
      <div className="project-details__nav">
        <button type="button" className="btn-secondary" onClick={onBack}>
          <ArrowLeft size={15} />
          <span>Back to Projects</span>
        </button>
      </div>

      <section className="panel-card project-hero" aria-labelledby="project-details-title">
        <div className="project-hero__top">
          <div className="project-hero__badges">
            <span className={`project-status project-status--${getProjectStatusClass(project.status)}`}>
              {project.status}
            </span>
            <span className="role-pill role-pill--neutral">
              <Shield size={12} />
              Role: {project.currentUserRole}
            </span>
          </div>

          <div className="project-hero__actions">
            {canEdit && !isEditing && (
              <button type="button" className="btn-secondary" onClick={startEditing}>
                <Pencil size={14} />
                <span>Edit Project</span>
              </button>
            )}
            {canDelete && !confirmDelete && (
              <button
                type="button"
                className="btn-danger-outline"
                onClick={() => {
                  setDeleteError('');
                  setConfirmDelete(true);
                }}
              >
                <Trash2 size={14} />
                <span>Delete Project</span>
              </button>
            )}
          </div>
        </div>

        {confirmDelete && (
          <div className="delete-confirm-bar" role="alert">
            <span>
              Delete <strong>{project.name}</strong> and all {tasks.length} associated{' '}
              {tasks.length === 1 ? 'task' : 'tasks'}? This cannot be undone.
            </span>
            <div className="delete-confirm-bar__actions">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setConfirmDelete(false)}
                disabled={isDeleting}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn-danger"
                onClick={handleConfirmDelete}
                disabled={isDeleting}
              >
                {isDeleting ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        )}

        {deleteError && (
          <div className="project-details-alert" role="alert">
            <AlertCircle size={15} />
            <span>{deleteError}</span>
          </div>
        )}

        {isEditing ? (
          <form className="project-edit-form" onSubmit={handleSaveEdit} noValidate>
            <div className="form-field">
              <label htmlFor="edit-project-name" className="form-label">
                Project Name <span className="form-required">*</span>
              </label>
              <input
                id="edit-project-name"
                type="text"
                className="form-input"
                value={editName}
                onChange={(e) => {
                  setEditName(e.target.value);
                  if (editError) setEditError('');
                }}
                disabled={isSavingEdit}
              />
            </div>

            <div className="form-field">
              <label htmlFor="edit-project-desc" className="form-label">
                Description
              </label>
              <textarea
                id="edit-project-desc"
                className="form-textarea"
                rows={3}
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
                disabled={isSavingEdit}
              />
            </div>

            {editError && <p className="form-error">{editError}</p>}

            <div className="project-edit-form__actions">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setIsEditing(false)}
                disabled={isSavingEdit}
              >
                Cancel
              </button>
              <button type="submit" className="btn-primary" disabled={isSavingEdit}>
                {isSavingEdit ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        ) : (
          <div className="project-hero__body">
            <div>
              <h2 id="project-details-title" className="project-hero__title">
                {project.name}
              </h2>
              <p className="project-hero__desc">
                {project.description || 'No project description provided.'}
              </p>
            </div>

            <div className="project-hero__progress-card">
              <div className="project-hero__progress-row">
                <span>Completion Progress</span>
                <strong>{project.progress}%</strong>
              </div>
              <div
                className="progress-track"
                role="progressbar"
                aria-valuenow={project.progress}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className="progress-fill"
                  style={{
                    width: `${project.progress}%`,
                    backgroundColor: project.accentColor || '#2563eb',
                  }}
                />
              </div>
              <p className="project-hero__stats">
                {project.completedCount} of {project.taskCount}{' '}
                {project.taskCount === 1 ? 'task' : 'tasks'} completed
              </p>
            </div>
          </div>
        )}
      </section>

      <div className="project-details__grid">
        <section className="panel-card" aria-labelledby="project-tasks-heading">
          <div className="panel-card__header">
            <div>
              <h3 id="project-tasks-heading" className="panel-card__title">
                Project Tasks
              </h3>
              <p className="panel-card__subtitle">
                {tasks.length} {tasks.length === 1 ? 'task' : 'tasks'} in this project
              </p>
            </div>

            <button
              type="button"
              className="btn-primary"
              onClick={() => onAddTaskToProject(project.id)}
            >
              <Plus size={15} />
              <span>Add Task</span>
            </button>
          </div>

          {tasks.length === 0 ? (
            <div className="empty-state">
              No tasks in this project yet. Click &ldquo;Add Task&rdquo; to create one.
            </div>
          ) : (
            <ul className="project-tasks-list">
              {tasks.map((task) => (
                <li key={task.id} className="project-task-item">
                  <div className="project-task-item__main">
                    <p className="project-task-item__title">{task.title}</p>
                    {task.description && (
                      <p className="project-task-item__desc">{task.description}</p>
                    )}
                    <div className="project-task-item__meta">
                      <span
                        className={`priority-badge priority-badge--${getPriorityModifier(task.priority)}`}
                      >
                        <Flag size={11} />
                        {task.priority}
                      </span>
                      <span className="task-row__date">
                        <Calendar size={13} />
                        {formatShortDate(task.dueDate)}
                      </span>
                    </div>
                  </div>

                  <div className="project-task-item__controls">
                    <select
                      className={`status-select status-select--${getStatusModifier(task.status)}`}
                      value={task.status}
                      onChange={(e) => onTaskStatusChange(task.id, e.target.value)}
                      aria-label={`Change status for ${task.title}`}
                    >
                      {TASK_STATUSES.map((statusOption) => (
                        <option key={statusOption} value={statusOption}>
                          {statusOption}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      className="kanban-card__delete"
                      onClick={() => onDeleteTask(task.id)}
                      aria-label={`Delete ${task.title}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="panel-card" aria-labelledby="project-members-heading">
          <div className="panel-card__header">
            <div>
              <h3 id="project-members-heading" className="panel-card__title">
                Team Members
              </h3>
              <p className="panel-card__subtitle">
                <Users size={13} className="inline-icon" /> {members.length}{' '}
                {members.length === 1 ? 'member' : 'members'} with access
              </p>
            </div>
          </div>

          {canManageMembers && (
            <form className="member-add-form" onSubmit={handleAddMemberSubmit} noValidate>
              <div className="member-add-form__inputs">
                <input
                  type="email"
                  className="form-input"
                  placeholder="Collaborator email..."
                  value={memberEmail}
                  onChange={(e) => {
                    setMemberEmail(e.target.value);
                    if (memberError) setMemberError('');
                  }}
                  disabled={isAddingMember}
                  aria-label="Member email address"
                />
                <select
                  className="form-select member-role-select"
                  value={memberRole}
                  onChange={(e) => setMemberRole(e.target.value)}
                  disabled={isAddingMember}
                  aria-label="Member role"
                >
                  <option value="member">Member</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <button
                type="submit"
                className="btn-primary member-add-btn"
                disabled={isAddingMember}
              >
                <UserPlus size={15} />
                <span>{isAddingMember ? 'Adding...' : 'Add Member'}</span>
              </button>
            </form>
          )}

          {memberError && (
            <p className="form-error member-error-msg" role="alert">
              {memberError}
            </p>
          )}

          <ul className="members-list">
            {members.map((member) => (
              <li key={member.id} className="member-row">
                <div className="member-row__info">
                  <div className="member-row__avatar" aria-hidden="true">
                    {member.initials}
                  </div>
                  <div className="member-row__text">
                    <p className="member-row__name">{member.name}</p>
                    <p className="member-row__email">{member.email}</p>
                  </div>
                </div>

                <div className="member-row__actions">
                  <span className={`role-pill role-pill--${member.role}`}>
                    {member.role}
                  </span>

                  {canManageMembers && member.role !== 'owner' && (
                    <button
                      type="button"
                      className="kanban-card__delete"
                      onClick={() => handleRemoveMemberClick(member.id)}
                      disabled={removingMemberId === member.id}
                      aria-label={`Remove ${member.name}`}
                      title={`Remove ${member.name}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
