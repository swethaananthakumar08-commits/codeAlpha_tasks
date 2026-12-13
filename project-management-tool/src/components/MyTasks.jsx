import { useState } from 'react';
import { Calendar, Flag, Plus } from 'lucide-react';
import {
  TASK_STATUSES,
  formatShortDate,
  getPriorityModifier,
  getStatusModifier,
} from '../utils/formatters';
import './MyTasks.css';

const FILTER_OPTIONS = ['All', ...TASK_STATUSES];

export default function MyTasks({
  tasks,
  onStatusChange,
  onOpenCreateModal,
  fullWidth = false,
}) {
  const [statusFilter, setStatusFilter] = useState('All');

  const visibleTasks =
    statusFilter === 'All'
      ? tasks
      : tasks.filter((task) => task.status === statusFilter);

  return (
    <section
      className={`panel-card ${fullWidth ? 'panel-card--full' : ''}`}
      aria-labelledby="my-tasks-heading"
    >
      <div className="panel-card__header my-tasks__header">
        <div>
          <h2 id="my-tasks-heading" className="panel-card__title">
            My Tasks
          </h2>
          <p className="panel-card__subtitle">
            {visibleTasks.length} {visibleTasks.length === 1 ? 'task' : 'tasks'} shown
          </p>
        </div>

        <div className="my-tasks__controls">
          <div className="filter-pills" role="tablist" aria-label="Filter tasks by status">
            {FILTER_OPTIONS.map((option) => (
              <button
                key={option}
                type="button"
                role="tab"
                aria-selected={statusFilter === option}
                className={`filter-pill ${statusFilter === option ? 'filter-pill--active' : ''}`}
                onClick={() => setStatusFilter(option)}
              >
                {option}
              </button>
            ))}
          </div>

          {fullWidth && onOpenCreateModal && (
            <button
              type="button"
              className="btn-secondary"
              onClick={onOpenCreateModal}
            >
              <Plus size={15} />
              <span>Add Task</span>
            </button>
          )}
        </div>
      </div>

      {visibleTasks.length === 0 ? (
        <div className="empty-state">
          No tasks found for the selected filter.
        </div>
      ) : (
        <div className="tasks-table-wrap">
          <table className="tasks-table">
            <thead>
              <tr>
                <th>Task Title</th>
                <th>Priority</th>
                <th>Due Date</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {visibleTasks.map((task) => (
                <tr key={task.id}>
                  <td>
                    <div className="task-row__title">{task.title}</div>
                    {task.project && (
                      <div className="task-row__project">{task.project}</div>
                    )}
                  </td>
                  <td>
                    <span
                      className={`priority-badge priority-badge--${getPriorityModifier(task.priority)}`}
                    >
                      <Flag size={11} />
                      {task.priority}
                    </span>
                  </td>
                  <td>
                    <span className="task-row__date">
                      <Calendar size={13} />
                      {formatShortDate(task.dueDate)}
                    </span>
                  </td>
                  <td>
                    <select
                      className={`status-select status-select--${getStatusModifier(task.status)}`}
                      value={task.status}
                      onChange={(e) => onStatusChange(task.id, e.target.value)}
                      aria-label={`Change status for ${task.title}`}
                    >
                      {TASK_STATUSES.map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
