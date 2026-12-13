import { useState } from 'react';
import { Calendar, ArrowUpRight, Plus } from 'lucide-react';
import { formatShortDate } from '../utils/formatters';
import './RecentProjects.css';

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

export default function RecentProjects({
  projects,
  hasSearchQuery = false,
  onViewAll,
  onCreateProject,
  onSelectProject,
}) {
  const [showNewForm, setShowNewForm] = useState(false);
  const [projectName, setProjectName] = useState('');
  const [projectDesc, setProjectDesc] = useState('');
  const [projectError, setProjectError] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  const handleProjectSubmit = async (event) => {
    event.preventDefault();
    const trimmed = projectName.trim();
    if (!trimmed) {
      setProjectError('Project name is required.');
      return;
    }

    setProjectError('');
    setIsCreating(true);
    try {
      await onCreateProject({ name: trimmed, description: projectDesc.trim() });
      setProjectName('');
      setProjectDesc('');
      setShowNewForm(false);
    } catch (err) {
      setProjectError(err?.message || 'Unable to create project.');
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <section className="panel-card" aria-labelledby="recent-projects-heading">
      <div className="panel-card__header">
        <div>
          <h2 id="recent-projects-heading" className="panel-card__title">
            Recent Projects
          </h2>
          <p className="panel-card__subtitle">
            Active initiatives and delivery progress
          </p>
        </div>

        <div className="panel-card__actions-row">
          {onCreateProject && (
            <button
              type="button"
              className="panel-card__action"
              onClick={() => setShowNewForm((prev) => !prev)}
            >
              <Plus size={14} />
              <span>New Project</span>
            </button>
          )}
          {onViewAll && (
            <button
              type="button"
              className="panel-card__action"
              onClick={onViewAll}
            >
              <span>View all</span>
              <ArrowUpRight size={15} />
            </button>
          )}
        </div>
      </div>

      {showNewForm && (
        <form className="inline-project-form" onSubmit={handleProjectSubmit} noValidate>
          <div className="inline-project-form__fields">
            <input
              type="text"
              className="form-input"
              placeholder="Project name (e.g., Mobile Redesign)"
              value={projectName}
              onChange={(e) => {
                setProjectName(e.target.value);
                if (projectError) setProjectError('');
              }}
              disabled={isCreating}
            />
            <input
              type="text"
              className="form-input"
              placeholder="Short description (optional)"
              value={projectDesc}
              onChange={(e) => setProjectDesc(e.target.value)}
              disabled={isCreating}
            />
          </div>
          {projectError && <p className="form-error">{projectError}</p>}
          <div className="inline-project-form__actions">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                setShowNewForm(false);
                setProjectError('');
              }}
              disabled={isCreating}
            >
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={isCreating}>
              {isCreating ? 'Creating...' : 'Save Project'}
            </button>
          </div>
        </form>
      )}

      {projects.length === 0 ? (
        <div className="empty-state">
          {hasSearchQuery
            ? 'No projects match your current search.'
            : 'No projects yet. Create a project or add your first task to start your workspace.'}
        </div>
      ) : (
        <div className="projects-grid">
          {projects.map((project) => (
            <article key={project.id} className="project-card">
              <div className="project-card__top">
                <span className="project-card__category">{project.category}</span>
                <span
                  className={`project-status project-status--${getProjectStatusClass(project.status)}`}
                >
                  {project.status}
                </span>
              </div>

              <h3 className="project-card__name">
                {onSelectProject ? (
                  <button
                    type="button"
                    className="project-card__title-btn"
                    onClick={() => onSelectProject(project.id)}
                  >
                    {project.name}
                  </button>
                ) : (
                  project.name
                )}
              </h3>
              <p className="project-card__desc">
                {project.description || 'Workspace project'}
              </p>

              <div className="project-card__progress-block">
                <div className="project-card__progress-header">
                  <span>Progress</span>
                  <span className="project-card__progress-value">
                    {project.progress}%
                  </span>
                </div>
                <div
                  className="progress-track"
                  role="progressbar"
                  aria-valuenow={project.progress}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`${project.name} completion`}
                >
                  <div
                    className="progress-fill"
                    style={{
                      width: `${project.progress}%`,
                      backgroundColor: project.accentColor,
                    }}
                  />
                </div>
              </div>

              <div className="project-card__footer">
                <div className="avatar-stack" aria-label="Assigned team">
                  {(project.team || []).map((initials) => (
                    <span key={initials} className="avatar-stack__item">
                      {initials}
                    </span>
                  ))}
                </div>
                <div className="project-card__footer-right">
                  <span className="project-card__due">
                    <Calendar size={13} />
                    {project.dueDate ? formatShortDate(project.dueDate) : 'No due date'}
                  </span>
                  {onSelectProject && (
                    <button
                      type="button"
                      className="project-card__details-btn"
                      onClick={() => onSelectProject(project.id)}
                    >
                      Details
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
