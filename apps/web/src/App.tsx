import { useOutletContext } from "react-router"
import { Fragment, useEffect, useState } from "react"
import {
  createTask,
  deleteTask,
  getProjects,
  getProjectTasks,
  updateTask,
} from "./services/api"
import type { CreateTaskInput, UpdateTaskInput } from "./services/api"
import type { Project, Task as ApiTask } from "./types/task"
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  CircleDashed,
  ClipboardList,
  Clock3
} from "lucide-react"
import "./App.css"
import Modal from './components/Modal'
import Calendar from './components/Calendar/Calendar'

type HealthResponse = {
  status: string;
  service: string;
  timestamp: string;
};

type DisplayTaskStatus = "Pending" | "In Progress" | "Done";
type DisplayPriority = "High" | "Medium" | "Low";
type Filter = "All" | DisplayTaskStatus;

type DashboardTask = {
  id: string;
  title: string;
  description: string;
  projectId: string;
  project: string;
  status: DisplayTaskStatus;
  priority: DisplayPriority;
  dueDate: string;
  dueDateISO: string;
};

type DashboardProject = {
  id: string;
  name: string;
  description: string;
  progress: number;
  color: string;
};

function mapStatus(status: ApiTask["status"]): DisplayTaskStatus {
  const statuses: Record<ApiTask["status"], DisplayTaskStatus> = {
    TODO: "Pending",
    IN_PROGRESS: "In Progress",
    DONE: "Done",
  };

  return statuses[status];
}

function mapPriority(priority: ApiTask["priority"]): DisplayPriority {
  const priorities: Record<ApiTask["priority"], DisplayPriority> = {
    HIGH: "High",
    MEDIUM: "Medium",
    LOW: "Low",
  };

  return priorities[priority];
}

function formatDueDate(dueDate: string | null): string {
  if (!dueDate) return "No Date";

  return new Intl.DateTimeFormat("en-US", {
    day: "numeric",
    month: "short",
  }).format(new Date(dueDate));
}

function toLocalDateISO(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0")

  return `${year}-${month}-${day}`;
}

function getWeekStart(date: Date): Date {
  const start = new Date(date);
  const day = start.getDay();

  const daysSinceMonday = (day + 6) % 7;

  start.setDate(start.getDate() - daysSinceMonday);
  start.setHours(0, 0, 0, 0);

  return start;
}

function getWeekEnd(date: Date): Date {
  const end = getWeekStart(date);
  end.setDate(end.getDate() + 6);
  end.setHours(23, 59, 59, 999);

  return end;
}

function App() {
  const { health } = useOutletContext<{
    health: HealthResponse | null;
  }>();
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskDescription, setNewTaskDescription] = useState("");
  const [newTaskStatus, setNewTaskStatus] =
    useState<CreateTaskInput["status"]>("TODO");
  const [newTaskPriority, setNewTaskPriority] =
    useState<CreateTaskInput["priority"]>("MEDIUM");
  const [newTaskDueDate, setNewTaskDueDate] = useState("");
  const [creatingTask, setCreatingTask] = useState(false);
  const [createTaskError, setCreateTaskError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("All");
  const [projects, setProjects] = useState<DashboardProject[]>([]);
  const [tasks, setTasks] = useState<DashboardTask[]>([]);
  const [loadingTasks, setLoadingTasks] = useState(true);
  const [tasksError, setTasksError] = useState<string | null>(null);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editTaskTitle, setEditTaskTitle] = useState("");
  const [editTaskDescription, setEditTaskDescription] = useState("");
  const [editTaskStatus, setEditTaskStatus] =
    useState<CreateTaskInput["status"]>("TODO");
  const [editTaskPriority, setEditTaskPriority] =
    useState<CreateTaskInput["priority"]>("MEDIUM");
  const [editTaskDueDate, setEditTaskDueDate] = useState("");
  const [updatingTask, setUpdatingTask] = useState(false);
  const [updateTaskError, setUpdateTaskError] = useState<string | null>(null);
  const [deletingTaskId, setDeletingTaskId] = useState<string | null>(null);
  const [deletingTaskError, setDeletingTaskError] = useState<string | null>(
    null,
  );
  const [selectedTask, setSelectedTask] = useState<DashboardTask | null>(null);

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      try {
        setLoadingTasks(true);
        setTasksError(null);

        const apiProjects = await getProjects();

        const results = await Promise.all(
          apiProjects.map(async (project: Project) => ({
            project,
            tasks: await getProjectTasks(project.id),
          })),
        );

        if (!active) return;

        const projectNames = new Map(
          apiProjects.map((project) => [project.id, project.name]),
        );

        const dashboardTasks: DashboardTask[] = results.flatMap(
          ({ tasks: projectTasks }) =>
            projectTasks.map((task: ApiTask) => ({
              id: task.id,
              title: task.title,
              description: task.description ?? "",
              projectId: task.projectId,
              project: projectNames.get(task.projectId) ?? "Unknown Project",
              status: mapStatus(task.status),
              priority: mapPriority(task.priority),
              dueDate: formatDueDate(task.dueDate),
              dueDateISO: task.dueDate ? task.dueDate.slice(0, 10) : "",
            })),
        );

        const dashboardProjects: DashboardProject[] = results.map(
          ({ project, tasks: projectTasks }, index) => {
            const completed = projectTasks.filter(
              (task) => task.status === "DONE",
            ).length;

            return {
              id: project.id,
              name: project.name,
              description: project.description ?? "No Description",
              progress:
                projectTasks.length === 0
                  ? 0
                  : Math.round((completed / projectTasks.length) * 100),
              color: ["purple", "blue", "green"][index % 3],
            };
          },
        );

        setProjects(dashboardProjects);
        setTasks(dashboardTasks);
      } catch (error) {
        if (active) {
          setTasksError(
            error instanceof Error ? error.message : "Data can not be loaded",
          );
        }
      } finally {
        if (active) setLoadingTasks(false);
      }
    }

    void loadDashboard();

    return () => {
      active = false;
    };
  }, []);

  async function handleCreateTask(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const title = newTaskTitle.trim();

    if (!title) {
      setCreateTaskError("Task title is required.");
      return;
    }

    if (!selectedProjectId) {
      setCreateTaskError("Please select a project.");
      return;
    }

    const input: CreateTaskInput = {
      title,
      description: newTaskDescription.trim() || undefined,
      status: newTaskStatus,
      priority: newTaskPriority,
      dueDate: newTaskDueDate
        ? new Date(`${newTaskDueDate}T12:00:00`).toISOString()
        : undefined,
    };

    try {
      setCreatingTask(true);
      setCreateTaskError(null);

      const createdTask = await createTask(selectedProjectId, input);
      const selectedProject = projects.find(
        (project) => project.id === selectedProjectId,
      );

      const dashboardTask: DashboardTask = {
        id: createdTask.id,
        title: createdTask.title,
        description: createdTask.description ?? "",
        projectId: createdTask.projectId,
        project: selectedProject?.name ?? "Unknown Project",
        status: mapStatus(createdTask.status),
        priority: mapPriority(createdTask.priority),
        dueDate: formatDueDate(createdTask.dueDate),
        dueDateISO: createdTask.dueDate ? createdTask.dueDate.slice(0, 10) : "",
      };

      setTasks((currentTasks) => [dashboardTask, ...currentTasks]);

      setProjects((currentProjects) =>
        currentProjects.map((project) => {
          if (project.id !== selectedProjectId) return project;

          const projectTasks = [
            ...tasks.filter((task) => task.project === project.name),
            dashboardTask,
          ];
          const completed = projectTasks.filter(
            (task) => task.status === "Done",
          ).length;

          return {
            ...project,
            progress: Math.round((completed / projectTasks.length) * 100),
          };
        }),
      );

      setNewTaskTitle("");
      setNewTaskDescription("");
      setNewTaskStatus("TODO");
      setNewTaskPriority("MEDIUM");
      setNewTaskDueDate("");
      setShowCreateForm(false);
    } catch (error) {
      setCreateTaskError(
        error instanceof Error ? error.message : "Could not create task.",
      );
    } finally {
      setCreatingTask(false);
    }
  }

  function startEditingTask(task: DashboardTask) {
    setEditingTaskId(task.id);
    setEditTaskTitle(task.title);
    setEditTaskDescription(task.description);
    setEditTaskStatus(
      task.status === "Pending"
        ? "TODO"
        : task.status === "In Progress"
          ? "IN_PROGRESS"
          : "DONE",
    );
    setEditTaskPriority(
      task.priority === "High"
        ? "HIGH"
        : task.priority === "Medium"
          ? "MEDIUM"
          : "LOW",
    );
    setEditTaskDueDate(task.dueDateISO);
    setUpdateTaskError(null);
  }

  async function handleUpdateTask(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!editingTaskId) return;

    const title = editTaskTitle.trim();

    if (!title) {
      setUpdateTaskError("Task title is required.");
      return;
    }

    const input: UpdateTaskInput = {
      title,
      description: editTaskDescription.trim(),
      status: editTaskStatus,
      priority: editTaskPriority,
      dueDate: editTaskDueDate
        ? new Date(`${editTaskDueDate}T12:00:00`).toISOString()
        : undefined,
    };

    try {
      setUpdatingTask(true);
      setUpdateTaskError(null);

      const updatedTask = await updateTask(editingTaskId, input);

      setTasks((currentTasks) =>
        currentTasks.map((task) =>
          task.id === updatedTask.id
            ? {
                ...task,
                title: updatedTask.title,
                description: updatedTask.description ?? "",
                projectId: updatedTask.projectId,
                status: mapStatus(updatedTask.status),
                priority: mapPriority(updatedTask.priority),
                dueDate: formatDueDate(updatedTask.dueDate),
                dueDateISO: updatedTask.dueDate
                  ? updatedTask.dueDate.slice(0, 10)
                  : "",
              }
            : task,
        ),
      );

      const updatedStatuses = new Map(
        tasks.map((task) => [task.id, task.status]),
      );
      updatedStatuses.set(updatedTask.id, mapStatus(updatedTask.status));

      setProjects((currentProjects) =>
        currentProjects.map((project) => {
          const projectTasks = tasks.filter(
            (task) => task.projectId === project.id,
          );

          const completed = projectTasks.filter(
            (task) => updatedStatuses.get(task.id) === "Done",
          ).length;

          return {
            ...project,
            progress: projectTasks.length
              ? Math.round((completed / projectTasks.length) * 100)
              : 0,
          };
        }),
      );

      setEditingTaskId(null);
    } catch (error) {
      setUpdateTaskError(
        error instanceof Error ? error.message : "Could not update task.",
      );
    } finally {
      setUpdatingTask(false);
    }
  }

  async function handleDeleteTask(task: DashboardTask) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${task.title}"? This action cannot be undone.`,
    );

    if (!confirmed) return;

    try {
      setDeletingTaskId(task.id);
      setDeletingTaskError(null);

      await deleteTask(task.id);

      const remainingTasks = tasks.filter(
        (currentTask) => currentTask.id !== task.id,
      );

      setTasks(remainingTasks);

      setProjects((currentProjects) =>
        currentProjects.map((project) => {
          const projectTasks = remainingTasks.filter(
            (currentTask) => currentTask.projectId === project.id,
          );

          const completedTasks = projectTasks.filter(
            (currentTask) => currentTask.status === "Done",
          ).length;

          return {
            ...project,
            progress:
              projectTasks.length > 0
                ? Math.round((completedTasks / projectTasks.length) * 100)
                : 0,
          };
        }),
      );

      if (editingTaskId === task.id) {
        setEditingTaskId(null);
      }
    } catch (error) {
      setDeletingTaskError(
        error instanceof Error ? error.message : "Could not delete task",
      );
    } finally {
      setDeletingTaskId(null);
    }
  }

  const today = new Date();
  const todayISO = toLocalDateISO(today);

  const weekStart = getWeekStart(today);
  const weekEnd = getWeekEnd(today);

  const weekStartISO = toLocalDateISO(weekStart);
  const weekEndISO = toLocalDateISO(weekEnd);

  const weeklyTasks = tasks
    .filter(
      (task) =>
        task.status !== "Done" &&
        task.dueDateISO !== "" &&
        task.dueDateISO >= weekStartISO &&
        task.dueDateISO <= weekEndISO,
    )
    .sort((a, b) => {
      if (a.dueDateISO !== b.dueDateISO) {
        return a.dueDateISO.localeCompare(b.dueDateISO);
      }

      return a.title.localeCompare(b.title)
    });
  
  const filteredTasks = 
    filter === 'All'
      ? weeklyTasks
      : weeklyTasks.filter((task) => task.status === filter)

  const completedTasks = tasks.filter(
    (task) => task.status === "Done",
  ).length;

  const inProgressTasks = tasks.filter(
    (task) => task.status === "In Progress",
  ).length;

  const pendingTasks = tasks.filter(
    (task) => task.status === "Pending",
  ).length;

  const overdueTasks = tasks.filter(
    (task) =>
      task.status !== "Done" &&
      task.dueDateISO !== "" &&
      task.dueDateISO < todayISO,
  ).length;

  return (
    <main className="main-content" id="inicio">
      <header className="topbar">
        <span className="breadcrumb">Personal Space / Dashboard</span>
        <span className="user-avatar" aria-label="User profile">
          U
        </span>
      </header>

      <div className="page-content">
        <section className="welcome-section">
          <div>
            <p className="eyebrow">YOUR WORKSPACE</p>
            <h1>Dashboard</h1>
            <p className="muted">
              Organize your projects and move forward step by step.
            </p>
          </div>
          <span className="today-label">
            {new Intl.DateTimeFormat("en-US", {
              day: "numeric",
              month: "short",
              year: "numeric",
            }).format(new Date())}
          </span>
        </section>

        <section className="stats-grid" aria-label="Task summary">
          <article className="stat-card">
            <div className="stat-heading">
              <span>Total Tasks</span>
              <span className="stat-icon purple-icon">
                <ClipboardList
                  size={16}
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
              </span>
            </div>
            <strong className="stat-number">{tasks.length}</strong>
            <span className="stat-caption">Across all projects</span>
          </article>

          <article className="stat-card">
            <div className="stat-heading">
              <span>Pending tasks</span>
              <span className="stat-icon orange-icon">
                <CircleDashed
                  size={16}
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
              </span>
            </div>
            <strong className="stat-number">{pendingTasks}</strong>
            <span className="stat-caption">To begin with</span>
          </article>

          <article className="stat-card">
            <div className="stat-heading">
              <span>In Progress</span>
              <span className="stat-icon blue-icon">
                <Clock3
                  size={16}
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
              </span>
            </div>
            <strong className="stat-number">{inProgressTasks}</strong>
            <span className="stat-caption">Currently underway</span>
          </article>

          <article className="stat-card">
            <div className="stat-heading">
              <span>Completed</span>
              <span className="stat-icon green-icon">
                <CheckCircle2
                  size={16}
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
              </span>
            </div>
            <strong className="stat-number">{completedTasks}</strong>
            <span className="stat-caption">Work completed</span>
          </article>

          <article className="stat-card">
            <div className="stat-heading">
              <span>Overdue</span>
              <span className="stat-icon red-icon">
                <AlertTriangle
                  size={16}
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
              </span>
            </div>
            <strong className="stat-number">{overdueTasks}</strong>
            <span className="stat-caption">Past due date</span>
          </article>
        </section>

        <section className="section-block tasks-section" id="tasks">
          <Calendar
            tasks={tasks}
            onSelectTask={(taskId) => {
              const task = tasks.find((item) => item.id === taskId);

              if (task) {
                setSelectedTask(task);
              }
            }}
            onCreateTask={(dateISO) => {
              setCreateTaskError(null);
              setSelectedProjectId((current) => current || projects[0]?.id || "");
              setNewTaskDueDate(dateISO);
              setShowCreateForm(true);
            }}
          />
        </section>

        <section className="section-block tasks-section" id="tareas">
          <div className="section-heading">
            <div>
              <h2>This Week's Tasks</h2>
              <p className="muted">
                Your tasks from Monday, {formatDueDate(weekStartISO)} to Sunday, {" "}
                {formatDueDate(weekEndISO)}.
              </p>
            </div>
          </div>

          <Modal
            isOpen={showCreateForm}
            onClose={() => setShowCreateForm(false)}
            title="Create task"
            size="large"
            isDismissible={!creatingTask}
          >
            {showCreateForm && (
              <form
                className="task-form task-form--modal"
                onSubmit={handleCreateTask}>

                <label>
                  Project
                  <select
                    value={selectedProjectId}
                    onChange={(event) => setSelectedProjectId(event.target.value)}
                    required
                  >
                    <option value="">Select a project</option>
                    {projects.map((project) => (
                      <option key={project.id} value={project.id}>
                        {project.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Title
                  <input
                    value={newTaskTitle}
                    onChange={(event) => setNewTaskTitle(event.target.value)}
                    maxLength={200}
                    required
                    placeholder="e.g. Implement login"
                  />
                </label>

                <label>
                  Description
                  <textarea
                    value={newTaskDescription}
                    onChange={(event) =>
                      setNewTaskDescription(event.target.value)
                    }
                    maxLength={2000}
                    rows={3}
                    placeholder="Describe the task..."
                  />
                </label>

                <div className="task-form-grid">
                  <label>
                    Status
                    <select
                      value={newTaskStatus}
                      onChange={(event) =>
                        setNewTaskStatus(
                          event.target.value as CreateTaskInput["status"],
                        )
                      }
                    >
                      <option value="TODO">Pending</option>
                      <option value="IN_PROGRESS">In Progress</option>
                      <option value="DONE">Done</option>
                    </select>
                  </label>

                  <label>
                    Priority
                    <select
                      value={newTaskPriority}
                      onChange={(event) =>
                        setNewTaskPriority(
                          event.target.value as CreateTaskInput["priority"],
                        )
                      }
                    >
                      <option value="LOW">Low</option>
                      <option value="MEDIUM">Medium</option>
                      <option value="HIGH">High</option>
                    </select>
                  </label>
                </div>

                <label>
                  Due Date
                  <input
                    type="date"
                    value={newTaskDueDate}
                    onChange={(event) => setNewTaskDueDate(event.target.value)}
                  />
                </label>

                {createTaskError && (
                  <p className="form-error" role="alert">
                    {createTaskError}
                  </p>
                )}

                <div className="task-form-actions">
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => {
                      setShowCreateForm(false);
                      setCreateTaskError(null);
                    }}
                    disabled={creatingTask}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="primary-button"
                    disabled={creatingTask || projects.length === 0}
                  >
                    {creatingTask ? "Creating..." : "Create Task"}
                  </button>
                </div>
              </form>
            )}
          </Modal>

          <Modal
            isOpen={selectedTask !== null}
            onClose={() => setSelectedTask(null)}
            title="Task details"
            size="medium"
          >
            {selectedTask && (
              <div className="task-details">
                <div className="task-details-header">
                  <h3>{selectedTask.title}</h3>

                  <span
                    className={`task-status status-${selectedTask.status
                      .toLowerCase()
                      .replace(" ", "-")}`}
                  >
                    {selectedTask.status}
                  </span>
                </div>

                <div className="task-details-field">
                  <span>Project</span>
                  <p>{selectedTask.project}</p>
                </div>

                <div className="task-details-field">
                  <span>Description</span>
                  <p>
                    {selectedTask.description.trim() ||
                      "No description provided."}
                  </p>
                </div>

                <div className="task-details-grid">
                  <div className="task-details-field">
                    <span>Priority</span>
                    <p>{selectedTask.priority}</p>
                  </div>

                  <div className="task-details-field">
                    <span>Due date</span>
                    <p>
                      {selectedTask.dueDateISO
                        ? selectedTask.dueDate
                        : "No due date"}
                    </p>
                  </div>
                </div>

                <div className="task-form-actions">
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => setSelectedTask(null)}
                  >
                    Close
                  </button>

                  <button
                    type="button"
                    className="primary-button"
                    onClick={() => {
                      startEditingTask(selectedTask);
                      setSelectedTask(null);
                    }}
                    disabled={updatingTask}
                  >
                    Edit task
                  </button>
                </div>
              </div>
            )}

          </Modal>

          <Modal
            isOpen={editingTaskId !== null}
            onClose={() => {
              if (!updatingTask) {
                setEditingTaskId(null);
                setUpdateTaskError(null);
              }
            }}
            title="Edit task"
            size="medium"
            isDismissible={!updatingTask}
          >
            {editingTaskId !== null && (
              <form
                className="task-form task-form--modal"
                onSubmit={handleUpdateTask}
              >
                <label>
                  Title
                  <input
                    value={editTaskTitle}
                    onChange={(event) =>
                      setEditTaskTitle(event.target.value)
                    }
                    maxLength={200}
                    required
                  />
                </label>

                <label>
                  Description
                  <textarea
                    value={editTaskDescription}
                    onChange={(event) =>
                      setEditTaskDescription(event.target.value)
                    }
                    maxLength={2000}
                    rows={3}
                  />
                </label>

                <div className="task-form-grid">
                  <label>
                    Status
                    <select
                      value={editTaskStatus}
                      onChange={(event) =>
                        setEditTaskStatus(
                          event.target.value as CreateTaskInput["status"],
                        )
                      }
                    >
                      <option value="TODO">Pending</option>
                      <option value="IN_PROGRESS">In Progress</option>
                      <option value="DONE">Done</option>
                    </select>
                  </label>

                  <label>
                    Priority
                    <select
                      value={editTaskPriority}
                      onChange={(event) =>
                        setEditTaskPriority(
                          event.target.value as CreateTaskInput["priority"],
                        )
                      }
                    >
                      <option value="LOW">Low</option>
                      <option value="MEDIUM">Medium</option>
                      <option value="HIGH">High</option>
                    </select>
                  </label>
                </div>

                <label>
                  Due Date
                  <input
                    type="date"
                    value={editTaskDueDate}
                    onChange={(event) =>
                      setEditTaskDueDate(event.target.value)
                    }
                  />
                </label>

                {updateTaskError && (
                  <p className="form-error" role="alert">
                    {updateTaskError}
                  </p>
                )}

                <div className="task-form-actions">
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => {
                      setEditingTaskId(null);
                      setUpdateTaskError(null);
                    }}
                    disabled={updatingTask}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="primary-button"
                    disabled={updatingTask}
                  >
                    {updatingTask ? "Saving..." : "Save Changes"}
                  </button>
                </div>
              </form>
            )}
          </Modal>

          <div className="task-filters" aria-label="Filter tasks">

            {(["All", "Pending", "In Progress", "Done"] as Filter[]).map(
              (option) => (
                <button
                  key={option}
                  type="button"
                  className={`filter-button ${filter === option ? "selected" : ""}`}
                  aria-pressed={filter === option}
                  onClick={() => setFilter(option)}
                >
                  {option}
                </button>
              ),
            )}
          </div>
          {loadingTasks && <p className="muted">Loading your tasks...</p>}

          {tasksError && (
            <p role="alert" className="empty-state">
              Your tasks couldn't be loaded {tasksError}
            </p>
          )}
          {deletingTaskError && (
            <p className="form-error" role="alert">
              {deletingTaskError}
            </p>
          )}
          <div className="task-list">
            {filteredTasks.map((task) => (
              <Fragment key={task.id}>
                <article className="task-row">
                  <span
                    className={`task-check ${task.status === "Done" ? "checked" : ""}`}
                    aria-hidden="true"
                  >
                    {task.status === "Done" ? (
                      <Check size={12} strokeWidth={2.5} aria-hidden='true'/>
                    ) : null}
                  </span>
                  <div className="task-info">
                    <strong
                      className={task.status === "Done" ? "task-done" : ""}
                    >
                      {task.title}
                    </strong>
                    <span>{task.project}</span>
                  </div>
                  <span
                    className={`priority priority-${task.priority.toLowerCase()}`}
                  >
                    {task.priority}
                  </span>
                  <span
                    className={`task-status status-${task.status.toLowerCase().replace(" ", "-")}`}
                  >
                    {task.status}
                  </span>
                  <span className="task-date">{task.dueDate}</span>
                  <button
                    type="button"
                    className="task-details-button"
                    onClick={() => setSelectedTask(task)}
                    aria-label={`View details for ${task.title}`}
                    title="View task details"
                  >
                    ›
                  </button>
                  <button
                    type="button"
                    className="action-button action-button--delete"
                    onClick={() => void handleDeleteTask(task)}
                    disabled={deletingTaskId != null || updatingTask}
                  >
                    {deletingTaskId === task.id ? "Deleting..." : "Delete"}
                  </button>
                </article>
              </Fragment>
            ))}

            {!loadingTasks && !tasksError && filteredTasks.length === 0 && (
              <p className="empty-state">There are no tasks for this filter.</p>
            )}
          </div>
        </section>

        <footer className="page-footer">
          Building TaskFlow step by step.
          {health && (
            <span>
              {" | "}
              API: {health.service} · {health.status}
            </span>
          )}
        </footer>
      </div>
    </main>
  )
}

export default App
