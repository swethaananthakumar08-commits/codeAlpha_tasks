import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, Loader2, RefreshCw } from 'lucide-react';
import {
  clearStoredToken,
  fetchCurrentUser,
  formatAuthenticatedUser,
  getStoredToken,
  saveStoredToken,
} from './utils/auth';
import {
  addProjectMember,
  createProject,
  createTask,
  deleteProject,
  deleteTask,
  fetchProjectDetails,
  fetchProjects,
  fetchTasks,
  removeProjectMember,
  updateProject,
  updateTaskStatus,
} from './utils/tasksApi';
import { LoginPage, RegisterPage } from './components/AuthPages';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import SummaryCards from './components/SummaryCards';
import RecentProjects from './components/RecentProjects';
import MyTasks from './components/MyTasks';
import KanbanBoard from './components/KanbanBoard';
import CreateTaskModal from './components/CreateTaskModal';
import ProjectDetails from './components/ProjectDetails';
import { TeamView, SettingsView } from './components/SecondaryViews';
import './App.css';

export default function App() {
  const [authUser, setAuthUser] = useState(null);
  const [authToken, setAuthToken] = useState(() => getStoredToken());
  const [authView, setAuthView] = useState('login');
  const [isCheckingAuth, setIsCheckingAuth] = useState(() => Boolean(getStoredToken()));

  const [activeNav, setActiveNav] = useState('overview');
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [isLoadingWorkspace, setIsLoadingWorkspace] = useState(false);
  const [workspaceError, setWorkspaceError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [modalInitialStatus, setModalInitialStatus] = useState('To Do');
  const [modalInitialProjectId, setModalInitialProjectId] = useState(null);

  const [selectedProjectId, setSelectedProjectId] = useState(null);
  const [projectDetails, setProjectDetails] = useState(null);
  const [isLoadingProjectDetails, setIsLoadingProjectDetails] = useState(false);
  const [projectDetailsError, setProjectDetailsError] = useState('');

  const handleLogout = useCallback(() => {
    clearStoredToken();
    setAuthToken(null);
    setAuthUser(null);
    setTasks([]);
    setProjects([]);
    setNotifications([]);
    setSelectedProjectId(null);
    setProjectDetails(null);
    setProjectDetailsError('');
    setWorkspaceError('');
    setAuthView('login');
    setIsMobileMenuOpen(false);
    setIsCreateModalOpen(false);
    setSearchQuery('');
  }, []);

  const loadWorkspaceData = useCallback(
    async (token) => {
      if (!token) return;
      setIsLoadingWorkspace(true);
      setWorkspaceError('');
      try {
        const [loadedProjects, loadedTasks] = await Promise.all([
          fetchProjects(token),
          fetchTasks(token),
        ]);
        setProjects(loadedProjects);
        setTasks(loadedTasks);
      } catch (error) {
        if (error && error.status === 401) {
          handleLogout();
          return;
        }
        setWorkspaceError(error?.message || 'Unable to load workspace data.');
      } finally {
        setIsLoadingWorkspace(false);
      }
    },
    [handleLogout]
  );

  const loadProjectDetails = useCallback(
    async (token, projectId) => {
      if (!token || !projectId) return;
      setIsLoadingProjectDetails(true);
      setProjectDetailsError('');
      try {
        const details = await fetchProjectDetails(token, projectId);
        setProjectDetails(details);
      } catch (error) {
        if (error && error.status === 401) {
          handleLogout();
          return;
        }
        setProjectDetailsError(error?.message || 'Unable to load project details.');
      } finally {
        setIsLoadingProjectDetails(false);
      }
    },
    [handleLogout]
  );

  useEffect(() => {
    const token = getStoredToken();
    if (!token) return undefined;

    let isMounted = true;
    fetchCurrentUser(token)
      .then(async (user) => {
        if (!isMounted || !user) return;
        setAuthToken(token);
        setAuthUser(formatAuthenticatedUser(user));
        await loadWorkspaceData(token);
      })
      .catch(() => {
        clearStoredToken();
        if (isMounted) {
          setAuthToken(null);
          setAuthUser(null);
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsCheckingAuth(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [loadWorkspaceData]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredProjects = useMemo(() => {
    if (!normalizedQuery) return projects;
    return projects.filter(
      (project) =>
        project.name.toLowerCase().includes(normalizedQuery) ||
        project.category.toLowerCase().includes(normalizedQuery) ||
        project.description.toLowerCase().includes(normalizedQuery)
    );
  }, [projects, normalizedQuery]);

  const filteredTasks = useMemo(() => {
    if (!normalizedQuery) return tasks;
    return tasks.filter(
      (task) =>
        task.title.toLowerCase().includes(normalizedQuery) ||
        task.description.toLowerCase().includes(normalizedQuery) ||
        (task.project && task.project.toLowerCase().includes(normalizedQuery)) ||
        task.priority.toLowerCase().includes(normalizedQuery)
    );
  }, [tasks, normalizedQuery]);

  const teamMembers = useMemo(() => {
    if (!authUser) return [];
    const activeTasksCount = tasks.filter((t) => t.status !== 'Completed').length;
    return [
      {
        id: `user-${authUser.id}`,
        name: authUser.name,
        role: authUser.role,
        department: 'Workspace Member',
        initials: authUser.initials,
        color: authUser.avatarColor,
        status: 'Online',
        activeTasks: activeTasksCount,
      },
    ];
  }, [authUser, tasks]);

  const handleSelectNav = (navId) => {
    setActiveNav(navId);
    setSelectedProjectId(null);
    setProjectDetails(null);
    setProjectDetailsError('');
  };

  const handleSelectProject = async (projectId) => {
    const token = authToken || getStoredToken();
    if (!token) {
      handleLogout();
      return;
    }
    setActiveNav('projects');
    setSelectedProjectId(projectId);
    setProjectDetails(null);
    await loadProjectDetails(token, projectId);
  };

  const handleBackFromProjectDetails = () => {
    setSelectedProjectId(null);
    setProjectDetails(null);
    setProjectDetailsError('');
  };

  const handleAuthSuccess = async (authPayload) => {
    const token = authPayload?.token || null;
    if (token) {
      saveStoredToken(token);
      setAuthToken(token);
    }
    if (authPayload?.user) {
      setAuthUser(formatAuthenticatedUser(authPayload.user));
    }
    setActiveNav('overview');
    setSelectedProjectId(null);
    setProjectDetails(null);
    setSearchQuery('');
    if (token) {
      await loadWorkspaceData(token);
    }
  };

  const handleOpenCreateModal = (defaultStatus = 'To Do', defaultProjectId = null) => {
    setModalInitialStatus(typeof defaultStatus === 'string' ? defaultStatus : 'To Do');
    setModalInitialProjectId(defaultProjectId);
    setIsCreateModalOpen(true);
  };

  const syncAfterTaskChange = async (token) => {
    try {
      const updatedProjects = await fetchProjects(token);
      setProjects(updatedProjects);
      if (selectedProjectId) {
        await loadProjectDetails(token, selectedProjectId);
      }
    } catch {
      // Non-blocking sync for secondary counters.
    }
  };

  const handleCreateTask = async (taskInput) => {
    const token = authToken || getStoredToken();
    if (!token) {
      handleLogout();
      throw new Error('Your session has expired. Please log in again.');
    }

    const savedTask = await createTask(token, taskInput);
    setTasks((prev) => [savedTask, ...prev.filter((t) => t.id !== savedTask.id)]);
    setNotifications((prev) => [
      {
        id: `notif-${Date.now()}`,
        title: `New task "${savedTask.title}" added to ${savedTask.status}`,
        time: 'Just now',
        unread: true,
      },
      ...prev,
    ]);

    await syncAfterTaskChange(token);
  };

  const handleCreateProject = async (projectInput) => {
    const token = authToken || getStoredToken();
    if (!token) {
      handleLogout();
      throw new Error('Your session has expired. Please log in again.');
    }

    const savedProject = await createProject(token, projectInput);
    setProjects((prev) => [savedProject, ...prev.filter((p) => p.id !== savedProject.id)]);
    setNotifications((prev) => [
      {
        id: `notif-${Date.now()}`,
        title: `Project "${savedProject.name}" created`,
        time: 'Just now',
        unread: true,
      },
      ...prev,
    ]);
  };

  const handleUpdateProject = async (projectId, updates) => {
    const token = authToken || getStoredToken();
    if (!token) {
      handleLogout();
      throw new Error('Your session has expired. Please log in again.');
    }

    const updatedProject = await updateProject(token, projectId, updates);
    setProjects((prev) =>
      prev.map((p) => (p.id === projectId ? updatedProject : p))
    );
    await Promise.all([
      loadWorkspaceData(token),
      loadProjectDetails(token, projectId),
    ]);
  };

  const handleDeleteProject = async (projectId) => {
    const token = authToken || getStoredToken();
    if (!token) {
      handleLogout();
      throw new Error('Your session has expired. Please log in again.');
    }

    await deleteProject(token, projectId);
    setSelectedProjectId(null);
    setProjectDetails(null);
    setProjectDetailsError('');
    await loadWorkspaceData(token);
  };

  const handleAddProjectMember = async (projectId, { email, role }) => {
    const token = authToken || getStoredToken();
    if (!token) {
      handleLogout();
      throw new Error('Your session has expired. Please log in again.');
    }

    await addProjectMember(token, projectId, { email, role });
    await Promise.all([
      loadWorkspaceData(token),
      loadProjectDetails(token, projectId),
    ]);
  };

  const handleRemoveProjectMember = async (projectId, userId) => {
    const token = authToken || getStoredToken();
    if (!token) {
      handleLogout();
      throw new Error('Your session has expired. Please log in again.');
    }

    await removeProjectMember(token, projectId, userId);
    await Promise.all([
      loadWorkspaceData(token),
      loadProjectDetails(token, projectId),
    ]);
  };

  const handleTaskStatusChange = async (taskId, newStatus) => {
    const token = authToken || getStoredToken();
    if (!token) {
      handleLogout();
      return;
    }

    const previousTasks = tasks;
    setTasks((prev) =>
      prev.map((task) =>
        task.id === taskId ? { ...task, status: newStatus } : task
      )
    );

    try {
      const updatedTask = await updateTaskStatus(token, taskId, newStatus);
      setTasks((prev) =>
        prev.map((task) => (task.id === taskId ? updatedTask : task))
      );
      await syncAfterTaskChange(token);
    } catch (error) {
      setTasks(previousTasks);
      if (error && error.status === 401) {
        handleLogout();
        return;
      }
      setWorkspaceError(error?.message || 'Unable to update task status.');
    }
  };

  const handleDeleteTask = async (taskId) => {
    const token = authToken || getStoredToken();
    if (!token) {
      handleLogout();
      return;
    }

    const previousTasks = tasks;
    setTasks((prev) => prev.filter((task) => task.id !== taskId));

    try {
      await deleteTask(token, taskId);
      await syncAfterTaskChange(token);
    } catch (error) {
      setTasks(previousTasks);
      if (error && error.status === 401) {
        handleLogout();
        return;
      }
      setWorkspaceError(error?.message || 'Unable to delete task.');
    }
  };

  const handleMarkAllRead = () => {
    setNotifications((prev) => prev.map((item) => ({ ...item, unread: false })));
  };

  if (isCheckingAuth) {
    return (
      <div className="auth-loading-screen" role="status" aria-live="polite">
        <Loader2 size={28} className="auth-spinner" />
        <p>Restoring your TaskFlow session...</p>
      </div>
    );
  }

  if (!authUser) {
    if (authView === 'register') {
      return (
        <RegisterPage
          onAuthSuccess={handleAuthSuccess}
          onSwitchToLogin={() => setAuthView('login')}
        />
      );
    }

    return (
      <LoginPage
        onAuthSuccess={handleAuthSuccess}
        onSwitchToRegister={() => setAuthView('register')}
      />
    );
  }

  return (
    <div className="app-shell">
      <Sidebar
        activeNav={activeNav}
        onSelectNav={handleSelectNav}
        user={authUser}
        taskCount={tasks.length}
        isOpen={isMobileMenuOpen}
        onClose={() => setIsMobileMenuOpen(false)}
        onLogout={handleLogout}
      />

      <div className="app-main">
        <Header
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onOpenCreateModal={() => handleOpenCreateModal('To Do', selectedProjectId)}
          onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
          notifications={notifications}
          onMarkAllRead={handleMarkAllRead}
          onLogout={handleLogout}
        />

        <main className="dashboard-content">
          {workspaceError && (
            <div className="workspace-banner workspace-banner--error" role="alert">
              <div className="workspace-banner__msg">
                <AlertCircle size={16} />
                <span>{workspaceError}</span>
              </div>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => loadWorkspaceData(authToken || getStoredToken())}
              >
                <RefreshCw size={14} />
                <span>Retry</span>
              </button>
            </div>
          )}

          {isLoadingWorkspace && tasks.length === 0 && projects.length === 0 ? (
            <div className="workspace-loading" role="status" aria-live="polite">
              <Loader2 size={22} className="auth-spinner" />
              <span>Loading your projects and tasks...</span>
            </div>
          ) : selectedProjectId ? (
            <ProjectDetails
              details={projectDetails}
              isLoading={isLoadingProjectDetails}
              error={projectDetailsError}
              onBack={handleBackFromProjectDetails}
              onRetry={() =>
                loadProjectDetails(authToken || getStoredToken(), selectedProjectId)
              }
              onUpdateProject={handleUpdateProject}
              onDeleteProject={handleDeleteProject}
              onAddMember={handleAddProjectMember}
              onRemoveMember={handleRemoveProjectMember}
              onTaskStatusChange={handleTaskStatusChange}
              onDeleteTask={handleDeleteTask}
              onAddTaskToProject={(projectId) => handleOpenCreateModal('To Do', projectId)}
            />
          ) : (
            <>
              {activeNav === 'overview' && (
                <>
                  <SummaryCards projects={projects} tasks={tasks} />

                  <div className="dashboard-split">
                    <RecentProjects
                      projects={filteredProjects}
                      hasSearchQuery={Boolean(normalizedQuery)}
                      onViewAll={() => handleSelectNav('projects')}
                      onCreateProject={handleCreateProject}
                      onSelectProject={handleSelectProject}
                    />
                    <MyTasks
                      tasks={filteredTasks}
                      onStatusChange={handleTaskStatusChange}
                    />
                  </div>

                  <KanbanBoard
                    tasks={filteredTasks}
                    onStatusChange={handleTaskStatusChange}
                    onDeleteTask={handleDeleteTask}
                    onOpenCreateModal={(status) => handleOpenCreateModal(status, null)}
                  />
                </>
              )}

              {activeNav === 'tasks' && (
                <>
                  <MyTasks
                    tasks={filteredTasks}
                    onStatusChange={handleTaskStatusChange}
                    onOpenCreateModal={() => handleOpenCreateModal('To Do', null)}
                    fullWidth
                  />
                  <KanbanBoard
                    tasks={filteredTasks}
                    onStatusChange={handleTaskStatusChange}
                    onDeleteTask={handleDeleteTask}
                    onOpenCreateModal={(status) => handleOpenCreateModal(status, null)}
                  />
                </>
              )}

              {activeNav === 'projects' && (
                <>
                  <SummaryCards projects={projects} tasks={tasks} />
                  <RecentProjects
                    projects={filteredProjects}
                    hasSearchQuery={Boolean(normalizedQuery)}
                    onCreateProject={handleCreateProject}
                    onSelectProject={handleSelectProject}
                  />
                </>
              )}

              {activeNav === 'team' && <TeamView members={teamMembers} />}

              {activeNav === 'settings' && (
                <SettingsView key={authUser.id} user={authUser} />
              )}
            </>
          )}
        </main>
      </div>

      {isCreateModalOpen && (
        <CreateTaskModal
          initialStatus={modalInitialStatus}
          initialProjectId={modalInitialProjectId}
          projects={projects}
          onClose={() => setIsCreateModalOpen(false)}
          onCreateTask={handleCreateTask}
        />
      )}
    </div>
  );
}
