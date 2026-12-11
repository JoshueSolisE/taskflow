import { useEffect, useMemo, useState } from "react"
import type { DragEvent, FormEvent } from "react"
import {
    createTask,
    deleteTask,
    getProjects,
    getProjectTasks,
    updateTask,
} from '../services/api'
import type { CreateTaskInput } from "../services/api"
import type { Task, Project, TaskStatus, TaskPriority } from '../types/task'
import DatePicker from '../components/DatePicker.tsx'
import Modal from '../components/Modal'

type TaskWithProject = Task & {
    projectName: string
}

type StatusFilter = 'ALL' | TaskStatus
type PriorityFilter = 'ALL' | TaskPriority

const statusLabels: Record<TaskStatus, string> = {
    TODO: 'Pending',
    IN_PROGRESS: 'In Progress',
    DONE: 'Done',
}

const priorityLabels: Record<TaskPriority, string> = {
    HIGH: 'High',
    MEDIUM: 'Medium',
    LOW: 'Low',
}

function formatDate(value: string | null): string {
    if (!value) return 'No due date'

    const date = new Date(`${value.slice(0, 10)}T12:00:00`)

    return new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
    }).format(date)
}

function isTaskOverdue(task: Task): boolean {
    if (!task.dueDate || task.status === 'DONE') {
        return false
    }

    const dueDate = task.dueDate.slice(0, 10)
    const now = new Date()
    const today = [
        now.getFullYear(),
        String(now.getMonth() + 1).padStart(2, '0'),
        String(now.getDate()).padStart(2, '0'),
    ].join('-')

    return dueDate < today
}

async function fetchTasksWithProjects(): Promise<{
    projects: Project[]
    tasks: TaskWithProject[]
}> {
    const projects = await getProjects()
    
    const results = await Promise.all(
        projects.map(async (project) => ({
            project,
            tasks: await getProjectTasks(project.id),
        })),
    )

    const tasks: TaskWithProject[] = results.flatMap(
        ({ project, tasks: projectTasks }) =>
            projectTasks.map((task) => ({
                ...task,
                projectName: project.name,
            })),
    )

    return { projects, tasks }
}

export default function TasksPage() {
    const [projects, setProjects] = useState<Project[]>([])
    const [tasks, setTasks] = useState<TaskWithProject[]>([])

    const [isLoading, setIsLoading] = useState(true)
    const [isSaving, setIsSaving] = useState(false)
    const [deletingTaskId, setDeletingTaskId] = useState<string | null>(null)
    
    const [error, setError] = useState<string | null>(null)
    const [success, setSuccess] = useState<string | null>(null)
    
    const [statusFilter, setStatusFilter] =
        useState<StatusFilter>('ALL')
    const [priorityFilter, setPriorityFilter] =
        useState<PriorityFilter>('ALL')
    const [projectFilter, setProjectFilter] = useState('ALL')
    const [kanbanProjectId, setKanbanProjectId] = useState('')

    const [showForm, setShowForm] = useState(false)
    const [editingTask, setEditingTask] = useState<TaskWithProject | null>(null,)
    const [taskToDelete, setTaskToDelete] =
        useState<TaskWithProject | null>(null)

    const [projectId, setProjectId] = useState('')
    const [title, setTitle] = useState('')
    const [description, setDescription] = useState('')
    const [status, setStatus] = useState<TaskStatus>('TODO')
    const [priority, setPriority] = useState<TaskPriority>('MEDIUM')
    const [dueDate, setDueDate] = useState('')
    const [viewMode, setViewMode] = useState<'list' | 'kanban'>('list')
    const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null)
    const [dragOverStatus, setDragOverStatus] = useState<TaskStatus | null>(null)
    const [updatingTaskIds, setUpdatingTaskIds] = useState<Set<string>>(
        () => new Set(),
    )

    async function loadTasks(showLoading = true) {
        try {
            if (showLoading) setIsLoading(true)
            setError(null)

            const data = await fetchTasksWithProjects()

            setProjects(data.projects)
            setTasks(data.tasks)
        } catch (err: unknown) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Tasks could not be loaded.',
            )
        } finally {
            if (showLoading) setIsLoading(false)
        }
    }

    useEffect(() => {
        let active = true

        async function initialLoad() {
            try {
                const data = await fetchTasksWithProjects()

                if (!active) return

                setProjects(data.projects)
                setTasks(data.tasks)
                setProjectId(data.projects[0]?.id ?? '')
                setKanbanProjectId(data.projects[0]?.id ?? '')
            } catch (err: unknown) {
                if (!active) return

                setError(
                    err instanceof Error
                        ? err.message
                        : 'Tasks could not be loaded',
                )
            } finally {
                if (active) setIsLoading(false)
            }
        }

        void initialLoad()

        return () => {
            active = false
        }
    }, [])

    function resetForm() {
        setShowForm(false)
        setEditingTask(null)
        setProjectId(projects[0]?.id ?? '')
        setTitle('')
        setDescription('')
        setStatus('TODO')
        setPriority('MEDIUM')
        setDueDate('')
    }

    function openCreateForm() {
        if (projects.length === 0) return

        setError(null)
        setSuccess(null)
        setEditingTask(null)
        setProjectId(projects[0]?.id ?? '')
        setTitle('')
        setDescription('')
        setStatus('TODO')
        setPriority('MEDIUM')
        setDueDate('')
        setShowForm(true)
    }

    function openEditForm(task: TaskWithProject) {
        setError(null)
        setSuccess(null)
        setEditingTask(task)
        setProjectId(task.projectId)
        setTitle(task.title)
        setDescription(task.description ?? '')
        setStatus(task.status)
        setPriority(task.priority)
        setDueDate(task.dueDate?.slice(0, 10) ?? '')
        setShowForm(true)
    }

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()

        if (!title.trim()) {
            setError('Task title is required.')
            return
        }

        if (!editingTask && !projectId) {
            setError('Please select a project.')
            return
        }

        const input: CreateTaskInput = {
            title: title.trim(),
            description: description.trim(),
            status,
            priority,
            dueDate: dueDate
                ? new Date(`${dueDate}T12:00:00`).toISOString()
                : undefined,
        }

        setIsSaving(true)
        setError(null)
        setSuccess(null)

        try {
            if (editingTask) {
                await updateTask(editingTask.id, input)
                setSuccess('Task updated successfully.')
            } else {
                await createTask(projectId, input)
                setSuccess('Task created successfully.')
            }

            resetForm()
            await loadTasks(false)
        } catch (err: unknown) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'The task could not be saved.',
            )
        } finally {
            setIsSaving(false)
        }
    }

    async function handleDelete(task: TaskWithProject) {
        setDeletingTaskId(task.id)
        setError(null)
        setSuccess(null)

        try {
            await deleteTask(task.id)

            setTasks((current) =>
                current.filter((item) => item.id !== task.id),
            )

            if (editingTask?.id === task.id) resetForm()
            
            setTaskToDelete(null)
            setSuccess('Task deleted successfully.')
        } catch (err: unknown) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'The task could not be deleted.',
            )
        } finally {
            setDeletingTaskId(null)
        }
    }

    function closeDeleteModal() {
        if (deletingTaskId !== null) return

        setTaskToDelete(null)
    }

    function handleTaskDragStart(
        event: DragEvent<HTMLElement>,
        task: TaskWithProject,
    ) {
        if (updatingTaskIds.has(task.id)) {
            event.preventDefault()
            return
        }

        setDraggedTaskId(task.id)
        event.dataTransfer.effectAllowed = 'move'
        event.dataTransfer.setData('text/plain', task.id)
    }

    function handleTaskDragEnd() {
        setDraggedTaskId(null)
        setDragOverStatus(null)
    }

    async function handleTaskDrop(
        event: DragEvent<HTMLDivElement>,
        targetStatus: TaskStatus,
    ) {
        event.preventDefault()
        setDragOverStatus(null)

        const taskId = event.dataTransfer.getData('text/plain') || draggedTaskId

        setDraggedTaskId(null)

        if (!taskId) return

        const task = tasks.find((item) => item.id === taskId)

        if (
            !task ||
            task.status === targetStatus ||
            updatingTaskIds.has(task.id)
        ) {
            return
        }

        const previousStatus = task.status

        setUpdatingTaskIds((current) => {
            const next = new Set(current)
            next.add(task.id)
            return next
        })

        setTasks((current) =>
            current.map((item) =>
                item.id === task.id
                    ? { ...item, status: targetStatus }
                    : item,
            ),
        )

        setError(null)
        setSuccess(null)

        try {
            await updateTask(task.id, { status: targetStatus })

            setSuccess(
                `Task moved to ${statusLabels[targetStatus]}.`,
            )
        } catch (err: unknown) {
            setTasks((current) =>
                current.map((item) =>
                    item.id === task.id
                        ? { ...item, status: previousStatus }
                        : item,
                ),
            )

            setError(
                err instanceof Error
                    ? `Could not update task status: ${err.message}`
                    : 'Could not update the task status.',
            )
        } finally {
            setUpdatingTaskIds((current) => {
                const next = new Set(current)
                next.delete(task.id)
                return next
            })
        }
    }

    const filteredTasks = useMemo(() => {
        return tasks
            .filter((task) => {
                const matchesStatus =
                    statusFilter === 'ALL' ||
                    task.status === statusFilter

                const matchesPriority =
                    priorityFilter === 'ALL' ||
                    task.priority === priorityFilter

                const matchesProject =
                    projectFilter === 'ALL' ||
                    task.projectId === projectFilter

                return matchesStatus && matchesPriority && matchesProject
            })
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    }, [tasks, statusFilter, priorityFilter, projectFilter])

    const kanbanTasks = useMemo(() => {
        return tasks
            .filter((task) => task.projectId === kanbanProjectId)
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    }, [tasks, kanbanProjectId])

    return (
        <main className="main-content">
            <div className="page-content">
                <header className="welcome-section">
                    <div>
                        <p className="eyebrow">YOUR WORKSPACE</p>
                        <h1>Tasks</h1>
                        <p className="muted">
                            Manage tasks across all your projects.
                        </p>
                    </div>

                    <button
                        type="button"
                        className="primary-button"
                        onClick={openCreateForm}
                        disabled={projects.length === 0}
                    >
                        + New Task
                    </button>
                </header>

                <section className="stats-grid" aria-label="Task summary">
                    <article className="stat-card">
                        <span className="stat-heading">Total Tasks</span>
                        <strong className="stat-number">{tasks.length}</strong>
                        <span className="stat-caption">Across all projects</span>
                    </article>

                    <article className="stat-card">
                        <span className="stat-heading">Pending</span>
                        <strong className="stat-number">{tasks.filter((task) => task.status === 'TODO').length}</strong>
                        <span className="stat-caption">Waiting to start</span>
                    </article>

                    <article className="stat-card">
                        <span className="stat-heading">In Progress</span>
                        <strong className="stat-number">{tasks.filter((task) => task.status === 'IN_PROGRESS').length}</strong>
                        <span className="stat-caption">Currently underway</span>
                    </article>

                    <article className="stat-card">
                        <span className="stat-heading">Completed</span>
                        <strong className="stat-number">{tasks.filter((task) => task.status === 'DONE').length}</strong>
                        <span className="stat-caption">Successfully finished</span>
                    </article>

                    <article className="stat-card">
                        <span className="stat-heading">Overdue</span>
                        <strong className="stat-number">
                            {tasks.filter(isTaskOverdue).length}
                        </strong>
                        <span className="stat-caption">Past due date</span>
                    </article>
                </section>

                <div className="task-view-switch" role="group" aria-label="Task view">
                    <button
                        type="button"
                        className={`task-view-button ${viewMode === 'list' ? 'active' : ''}`}
                        aria-pressed={viewMode === 'list'}
                        onClick={() => setViewMode('list')}
                    >
                        List
                    </button>

                    <button
                        type="button"
                        className={`task-view-button ${viewMode === 'kanban' ? 'active' : ''}`}
                        aria-pressed={viewMode === 'kanban'}
                        onClick={() => setViewMode('kanban')}
                    >
                        Kanban
                    </button>
                </div>

                {error && <p className="form-error" role="alert">{error}</p>}
                {success && <p role="status">{success}</p>}
                
                <Modal
                    isOpen={showForm}
                    onClose={resetForm}
                    title={editingTask ? 'Edit Task' : 'Create Task'}
                    size="medium"
                    isDismissible={!isSaving}
                >
                    <form className="modal-form" onSubmit={handleSubmit}>
                        {!editingTask && (
                            <label className="task-form-field">
                                Project
                                <select
                                    value={projectId}
                                    onChange={(event) => setProjectId(event.target.value)}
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
                        )}

                        {editingTask && (
                            <p className="muted">
                                Project: {editingTask.projectName}
                            </p>
                        )}

                        <label className="task-form-field">
                            Title
                            <input
                                value={title}
                                onChange={(event) => setTitle(event.target.value)}
                                maxLength={200}
                                required
                                placeholder="e.g. Implement Login"
                            />
                        </label>

                        <label className="task-form-field">
                            Description
                            <textarea
                                value={description}
                                onChange={(event) => setDescription(event.target.value)}
                                maxLength={2000}
                                rows={3}
                                placeholder="Describe the task..."
                            />
                        </label>

                        <div className="task-form-grid">
                            <label className="task-form-field">
                                Status
                                <select
                                    value={status}
                                    onChange={(event) =>
                                        setStatus(event.target.value as TaskStatus)
                                    }
                                >
                                    <option value="TODO">Pending</option>
                                    <option value="IN_PROGRESS">In Progress</option>
                                    <option value="DONE">Done</option>
                                </select>
                            </label>

                            <label className="task-form-field">
                                Priority
                                <select
                                    value={priority}
                                    onChange={(event) =>
                                        setPriority(event.target.value as TaskPriority)
                                    }
                                >
                                    <option value="LOW">Low</option>
                                    <option value="MEDIUM">Medium</option>
                                    <option value="HIGH">High</option>
                                </select>
                            </label>
                        </div>

                        <div className="task-form-field">
                            <label htmlFor="task-due-date">Due Date</label>
                            <DatePicker
                                id="task-due-date"
                                value={dueDate}
                                onChange={setDueDate}
                                placeholder="Pick a due date"
                            />
                        </div>

                        <div className="form-actions">
                            <button
                                type="button"
                                className="action-button action-button--secondary"
                                onClick={resetForm}
                                disabled={isSaving}
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                className="action-button action-button--primary"
                                disabled={isSaving}
                            >
                                {isSaving
                                    ? 'Saving...'
                                    : editingTask
                                        ? 'Save Changes'
                                        : 'Create Task'}
                            </button>
                        </div>
                    </form>
                </Modal>

                <Modal
                    isOpen={taskToDelete !== null}
                    onClose={closeDeleteModal}
                    title="Delete Task"
                    size="small"
                    isDismissible={deletingTaskId === null}
                >
                    {taskToDelete && (
                        <div className="modal-form">
                            <p>
                                Are you sure you want to delete{' '}
                                <strong>{taskToDelete.title}</strong>?
                                This action cannot be undone.
                            </p>

                            <div className="form-actions">
                                <button
                                    type="button"
                                    className="action-button action-button--secondary"
                                    onClick={closeDeleteModal}
                                    disabled={deletingTaskId !== null}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="button"
                                    className="action-button action-button--delete"
                                    onClick={() => void handleDelete(taskToDelete)}
                                    disabled={deletingTaskId !== null}
                                >
                                    {deletingTaskId === taskToDelete.id
                                        ? 'Deleting...'
                                        : 'Delete Task'}
                                </button>
                            </div>
                        </div>
                    )}
                </Modal>

                <section className="section-block" aria-label="Task views">
                    {viewMode === 'list' ? (
                        <>
                            <div className="section-heading">
                                <div>
                                    <h2>All Tasks</h2>
                                    <p className="muted">
                                        {filteredTasks.length} of {tasks.length} tasks
                                    </p>
                                </div>
                            </div>

                            <div className="task-compact-filters">
                                <label>
                                    Project
                                    <select
                                        value={projectFilter}
                                        onChange={(event) => setProjectFilter(event.target.value)}
                                    >
                                        <option value="ALL">All projects</option>
                                        {projects.map((project) => (
                                            <option key={project.id} value={project.id}>
                                                {project.name}
                                            </option>
                                        ))}
                                    </select>
                                </label>

                                <label>
                                    Status
                                    <select
                                        value={statusFilter}
                                        onChange={(event) =>
                                            setStatusFilter(event.target.value as StatusFilter)
                                        }
                                    >
                                        <option value="ALL">All statuses</option>
                                        <option value="TODO">Pending</option>
                                        <option value="IN_PROGRESS">In Progress</option>
                                        <option value="DONE">Completed</option>
                                    </select>
                                </label>

                                <label>
                                    Priority
                                    <select
                                        value={priorityFilter}
                                        onChange={(event) =>
                                            setPriorityFilter(event.target.value as PriorityFilter)
                                        }
                                    >
                                        <option value="ALL">All priorities</option>
                                        <option value="HIGH">High</option>
                                        <option value="MEDIUM">Medium</option>
                                        <option value="LOW">Low</option>
                                    </select>
                                </label>

                                <button
                                    type="button"
                                    className="secondary-button"
                                    onClick={() => {
                                        setProjectFilter('ALL')
                                        setStatusFilter('ALL')
                                        setPriorityFilter('ALL')
                                    }}
                                >
                                    Reset
                                </button>
                            </div>

                            {isLoading && (
                                <p className="muted" role="status">Loading tasks...</p>
                            )}

                            {!isLoading && filteredTasks.length === 0 && (
                                <p className="empty-state">
                                    No tasks match your current filters.
                                </p>
                            )}

                            {!isLoading && filteredTasks.length > 0 && (
                                <div className="task-list">
                                    {filteredTasks.map((task) => (
                                        <article className="task-row" key={task.id}>
                                            <div className="task-info">
                                                <strong>{task.title}</strong>
                                                <span>{task.projectName}</span>
                                                {task.description && (
                                                    <span>{task.description}</span>
                                                )}
                                            </div>

                                            <span
                                                className={`priority priority-${priorityLabels[task.priority].toLowerCase()}`}
                                            >
                                                {priorityLabels[task.priority]}
                                            </span>

                                            <span
                                                className={`task-status status-${statusLabels[task.status].toLowerCase().replace(' ', '-')}`}
                                            >
                                                {statusLabels[task.status]}
                                            </span>

                                            <span className="task-date">
                                                {formatDate(task.dueDate)}
                                            </span>

                                            <button
                                                type="button"
                                                className="action-button action-button--edit"
                                                onClick={() => openEditForm(task)}
                                                disabled={isSaving || deletingTaskId !== null}
                                            >
                                                Edit
                                            </button>

                                            <button
                                                type="button"
                                                className="action-button action-button--delete"
                                                onClick={() => {
                                                    setError(null)
                                                    setSuccess(null)
                                                    setTaskToDelete(task)
                                                }}
                                                disabled={isSaving || deletingTaskId !== null}
                                            >
                                                Delete
                                            </button>
                                        </article>
                                    ))}
                                </div>
                            )}
                        </>
                    ) : (
                        <>
                            <div className="section-heading kanban-heading">
                                <div>
                                    <h2>Project Board</h2>
                                    <p className="muted">
                                        Organize tasks by their current status.
                                    </p>
                                </div>

                                <label className="kanban-project-select">
                                    Project
                                    <select
                                        value={kanbanProjectId}
                                        onChange={(event) => setKanbanProjectId(event.target.value)}
                                        disabled={projects.length === 0}
                                    >
                                        {projects.length === 0 && (
                                            <option value="">No projects available</option>
                                        )}
                                        {projects.map((project) => (
                                            <option key={project.id} value={project.id}>
                                                {project.name}
                                            </option>
                                        ))}
                                    </select>
                                </label>
                            </div>

                            {isLoading && (
                                <p className="muted" role="status">Loading tasks...</p>
                            )}

                            {!isLoading && projects.length === 0 && (
                                <p className="empty-state">
                                    Create a project before using the Kanban board.
                                </p>
                            )}

                            {!isLoading && projects.length > 0 && (
                                <div className="kanban-board">
                                    {([
                                        { status: 'TODO', title: 'Pending' },
                                        { status: 'IN_PROGRESS', title: 'In Progress' },
                                        { status: 'DONE', title: 'Completed' },
                                    ] as const).map((column) => {
                                        const columnTasks = kanbanTasks.filter(
                                            (task) => task.status === column.status,
                                        )

                                        return (
                                            <div
                                                className={`kanban-column ${
                                                    dragOverStatus === column.status ? 'kanban-column--drag-over' : ''
                                                }`}
                                                key={column.status}
                                                onDragOver={(event) => {
                                                    event.preventDefault()
                                                    event.dataTransfer.dropEffect = 'move'
                                                    setDragOverStatus(column.status)
                                                }}
                                                onDragLeave={(event) => {
                                                    if (!event.currentTarget.contains(event.relatedTarget as Node)) {
                                                        setDragOverStatus(null)
                                                    }
                                                }}
                                                onDrop={(event) => void handleTaskDrop(event, column.status)}
                                            >
                                                <div className="kanban-column-heading">
                                                    <h3>{column.title}</h3>
                                                    <span>{columnTasks.length}</span>
                                                </div>

                                                <div className="kanban-column-content">
                                                    {columnTasks.length === 0 ? (
                                                        <p className="kanban-empty">
                                                            No tasks
                                                        </p>
                                                    ) : (
                                                        columnTasks.map((task) => (
                                                            <article
                                                                className={`kanban-card ${
                                                                    draggedTaskId === task.id ? 'kanban-card--dragging' : ''
                                                                }`}
                                                                key={task.id}
                                                                draggable={!updatingTaskIds.has(task.id)}
                                                                onDragStart={(event) => handleTaskDragStart(event, task)}
                                                                onDragEnd={handleTaskDragEnd}
                                                            >
                                                                <div className="kanban-card-top">
                                                                    <span
                                                                        className={`priority priority-${priorityLabels[task.priority].toLowerCase()}`}
                                                                    >
                                                                        {priorityLabels[task.priority]}
                                                                    </span>

                                                                    {isTaskOverdue(task) && (
                                                                        <span className="kanban-overdue">
                                                                            Overdue
                                                                        </span>
                                                                    )}
                                                                </div>

                                                                <h4>{task.title}</h4>

                                                                {task.description && (
                                                                    <p>{task.description}</p>
                                                                )}

                                                                <span className="task-date">
                                                                    Due: {formatDate(task.dueDate)}
                                                                </span>

                                                                <div className="kanban-card-actions">
                                                                    <button
                                                                        type="button"
                                                                        className="action-button action-button--edit"
                                                                        onClick={() => openEditForm(task)}
                                                                        disabled={isSaving || deletingTaskId !== null || updatingTaskIds.has(task.id)}
                                                                    >
                                                                        Edit
                                                                    </button>

                                                                    <button
                                                                        type="button"
                                                                        className="action-button action-button--delete"
                                                                        onClick={() => {
                                                                            setError(null)
                                                                            setSuccess(null)
                                                                            setTaskToDelete(task)
                                                                        }}
                                                                        disabled={isSaving || deletingTaskId !== null || updatingTaskIds.has(task.id)}
                                                                    >
                                                                        Delete
                                                                    </button>
                                                                </div>
                                                            </article>
                                                        ))
                                                    )}
                                                </div>
                                            </div>
                                        )
                                    })}
                                </div>
                            )}
                        </>
                    )}
                </section>
            </div>
        </main>
    )
}