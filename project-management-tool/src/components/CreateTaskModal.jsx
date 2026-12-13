import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { PRIORITY_LEVELS, TASK_STATUSES } from '../utils/formatters';
import './CreateTaskModal.css';

export default function CreateTaskModal({
  initialStatus = 'To Do',
  initialProjectId = null,
  projects,
  onClose,
  onCreateTask,
}) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [dueDate, setDueDate] = useState('2026-12-20');
  const [status, setStatus] = useState(initialStatus);
  const [projectId, setProjectId] = useState(() => {
    if (initialProjectId) return String(initialProjectId);
    return projects[0]?.id ? String(projects[0].id) : '';
  });
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose, isSubmitting]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError('Please enter a task title.');
      return;
    }

    setError('');
    setIsSubmitting(true);
    try {
      await onCreateTask({
        title: trimmedTitle,
        description: description.trim(),
        priority,
        dueDate,
        status,
        projectId: projectId ? Number(projectId) : null,
      });
      onClose();
    } catch (err) {
      setError(err?.message || 'Unable to save task. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-task-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose();
      }}
    >
      <div className="modal-card">
        <div className="modal-card__header">
          <div>
            <h2 id="create-task-title" className="modal-card__title">
              Create New Task
            </h2>
            <p className="modal-card__subtitle">
              Add a task to your workspace and Kanban board.
            </p>
          </div>
          <button
            type="button"
            className="modal-card__close"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        <form className="modal-form" onSubmit={handleSubmit} noValidate>
          <div className="form-field">
            <label htmlFor="task-title" className="form-label">
              Task Title <span className="form-required">*</span>
            </label>
            <input
              id="task-title"
              type="text"
              className={`form-input ${error ? 'form-input--error' : ''}`}
              placeholder="e.g., Prepare sprint release notes"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError('');
              }}
              disabled={isSubmitting}
              autoFocus
            />
            {error && <p className="form-error">{error}</p>}
          </div>

          <div className="form-field">
            <label htmlFor="task-description" className="form-label">
              Description
            </label>
            <textarea
              id="task-description"
              className="form-textarea"
              rows={3}
              placeholder="Outline key details, deliverables, or acceptance criteria..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              disabled={isSubmitting}
            />
          </div>

          <div className="form-grid">
            <div className="form-field">
              <label htmlFor="task-priority" className="form-label">
                Priority
              </label>
              <select
                id="task-priority"
                className="form-select"
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                disabled={isSubmitting}
              >
                {PRIORITY_LEVELS.map((level) => (
                  <option key={level} value={level}>
                    {level}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="task-due-date" className="form-label">
                Due Date
              </label>
              <input
                id="task-due-date"
                type="date"
                className="form-input"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                disabled={isSubmitting}
              />
            </div>
          </div>

          <div className="form-grid">
            <div className="form-field">
              <label htmlFor="task-status" className="form-label">
                Status
              </label>
              <select
                id="task-status"
                className="form-select"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                disabled={isSubmitting}
              >
                {TASK_STATUSES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="task-project" className="form-label">
                Project
              </label>
              <select
                id="task-project"
                className="form-select"
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                disabled={isSubmitting}
              >
                {projects.length === 0 ? (
                  <option value="">My Workspace (Default)</option>
                ) : (
                  projects.map((proj) => (
                    <option key={proj.id} value={String(proj.id)}>
                      {proj.name}
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>

          <div className="modal-form__actions">
            <button
              type="button"
              className="btn-secondary"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-primary"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Saving...' : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
