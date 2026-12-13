import { useState } from 'react';
import {
  Calendar,
  Flag,
  GripVertical,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  TASK_STATUSES,
  formatShortDate,
  getPriorityModifier,
  getStatusModifier,
} from '../utils/formatters';
import './KanbanBoard.css';

export default function KanbanBoard({
  tasks,
  onStatusChange,
  onDeleteTask,
  onOpenCreateModal,
}) {
  const [draggedTaskId, setDraggedTaskId] = useState(null);
  const [dragOverColumn, setDragOverColumn] = useState(null);

  const handleDragStart = (event, taskId) => {
    setDraggedTaskId(taskId);
    event.dataTransfer.setData('text/plain', taskId);
    event.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (event, status) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    if (dragOverColumn !== status) {
      setDragOverColumn(status);
    }
  };

  const handleDrop = (event, targetStatus) => {
    event.preventDefault();
    const droppedId = event.dataTransfer.getData('text/plain') || draggedTaskId;
    if (droppedId) {
      onStatusChange(droppedId, targetStatus);
    }
    setDraggedTaskId(null);
    setDragOverColumn(null);
  };

  const handleDragEnd = () => {
    setDraggedTaskId(null);
    setDragOverColumn(null);
  };

  return (
    <section className="kanban-section" aria-labelledby="kanban-heading">
      <div className="kanban-section__header">
        <div>
          <h2 id="kanban-heading" className="panel-card__title">
            Kanban Board
          </h2>
          <p className="panel-card__subtitle">
            Drag cards between columns or switch status directly
          </p>
        </div>

        <button
          type="button"
          className="btn-secondary"
          onClick={() => onOpenCreateModal('To Do')}
        >
          <Plus size={15} />
          <span>New Board Task</span>
        </button>
      </div>

      <div className="kanban-grid">
        {TASK_STATUSES.map((columnStatus) => {
          const columnTasks = tasks.filter((t) => t.status === columnStatus);
          const statusMod = getStatusModifier(columnStatus);
          const isDropTarget = dragOverColumn === columnStatus;

          return (
            <div
              key={columnStatus}
              className={`kanban-column ${isDropTarget ? 'kanban-column--drop-active' : ''}`}
              onDragOver={(e) => handleDragOver(e, columnStatus)}
              onDragLeave={() => setDragOverColumn(null)}
              onDrop={(e) => handleDrop(e, columnStatus)}
            >
              <div className="kanban-column__header">
                <div className="kanban-column__title-wrap">
                  <span
                    className={`kanban-column__dot kanban-column__dot--${statusMod}`}
                    aria-hidden="true"
                  />
                  <h3 className="kanban-column__title">{columnStatus}</h3>
                  <span className="kanban-column__count">{columnTasks.length}</span>
                </div>

                <button
                  type="button"
                  className="kanban-column__add"
                  onClick={() => onOpenCreateModal(columnStatus)}
                  aria-label={`Add task to ${columnStatus}`}
                >
                  <Plus size={15} />
                </button>
              </div>

              <div className="kanban-column__list">
                {columnTasks.length === 0 ? (
                  <div className="kanban-empty">
                    Drop a task here or click + to add one.
                  </div>
                ) : (
                  columnTasks.map((task) => (
                    <article
                      key={task.id}
                      className={`kanban-card ${draggedTaskId === task.id ? 'kanban-card--dragging' : ''}`}
                      draggable
                      onDragStart={(e) => handleDragStart(e, task.id)}
                      onDragEnd={handleDragEnd}
                    >
                      <div className="kanban-card__top">
                        <span
                          className={`priority-badge priority-badge--${getPriorityModifier(task.priority)}`}
                        >
                          <Flag size={11} />
                          {task.priority}
                        </span>

                        <div className="kanban-card__tools">
                          <span className="kanban-card__grip" aria-hidden="true">
                            <GripVertical size={14} />
                          </span>
                          <button
                            type="button"
                            className="kanban-card__delete"
                            onClick={() => onDeleteTask(task.id)}
                            aria-label={`Delete ${task.title}`}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>

                      <h4 className="kanban-card__title">{task.title}</h4>

                      {task.description && (
                        <p className="kanban-card__desc">{task.description}</p>
                      )}

                      <div className="kanban-card__meta">
                        <span className="kanban-card__due">
                          <Calendar size={13} />
                          {formatShortDate(task.dueDate)}
                        </span>

                        <select
                          className={`status-select status-select--${statusMod}`}
                          value={task.status}
                          onChange={(e) => onStatusChange(task.id, e.target.value)}
                          aria-label={`Move ${task.title} to column`}
                        >
                          {TASK_STATUSES.map((statusOption) => (
                            <option key={statusOption} value={statusOption}>
                              {statusOption}
                            </option>
                          ))}
                        </select>
                      </div>
                    </article>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
