export const TASK_STATUSES = ['To Do', 'In Progress', 'Completed'];

export const PRIORITY_LEVELS = ['High', 'Medium', 'Low'];

export function formatShortDate(dateString) {
  if (!dateString) return 'No date';
  const parsed = new Date(`${dateString}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateString;
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function getPriorityModifier(priority) {
  switch (priority) {
    case 'High':
      return 'high';
    case 'Medium':
      return 'medium';
    case 'Low':
      return 'low';
    default:
      return 'medium';
  }
}

export function getStatusModifier(status) {
  switch (status) {
    case 'To Do':
      return 'todo';
    case 'In Progress':
      return 'progress';
    case 'Completed':
      return 'completed';
    default:
      return 'todo';
  }
}
