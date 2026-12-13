import {
  FolderKanban,
  ListTodo,
  Clock3,
  CheckCircle2,
} from 'lucide-react';
import './SummaryCards.css';

export default function SummaryCards({ projects, tasks }) {
  const totalProjects = projects.length;
  const totalTasks = tasks.length;
  const inProgressCount = tasks.filter((t) => t.status === 'In Progress').length;
  const completedCount = tasks.filter((t) => t.status === 'Completed').length;
  const completionRate =
    totalTasks > 0 ? Math.round((completedCount / totalTasks) * 100) : 0;

  const cards = [
    {
      id: 'total-projects',
      label: 'Total Projects',
      value: totalProjects,
      meta: `${projects.filter((p) => p.status !== 'Completed').length} active streams`,
      icon: FolderKanban,
      tone: 'blue',
    },
    {
      id: 'total-tasks',
      label: 'Total Tasks',
      value: totalTasks,
      meta: `${tasks.filter((t) => t.status === 'To Do').length} waiting in To Do`,
      icon: ListTodo,
      tone: 'indigo',
    },
    {
      id: 'in-progress',
      label: 'In Progress',
      value: inProgressCount,
      meta: 'Currently being worked on',
      icon: Clock3,
      tone: 'amber',
    },
    {
      id: 'completed',
      label: 'Completed',
      value: completedCount,
      meta: `${completionRate}% completion rate`,
      icon: CheckCircle2,
      tone: 'green',
    },
  ];

  return (
    <section className="summary-grid" aria-label="Workspace Summary">
      {cards.map(({ id, label, value, meta, icon: Icon, tone }) => (
        <article key={id} className="summary-card">
          <div className="summary-card__top">
            <span className="summary-card__label">{label}</span>
            <div className={`summary-card__icon summary-card__icon--${tone}`} aria-hidden="true">
              <Icon size={19} />
            </div>
          </div>
          <p className="summary-card__value">{value}</p>
          <p className="summary-card__meta">{meta}</p>
        </article>
      ))}
    </section>
  );
}
