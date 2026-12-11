import { Link } from 'react-router'
import { useEffect, useState } from "react"
import { 
    createProject,
    deleteProject,
    getProjects,
    updateProject,
} from '../services/api'
import type { Project } from '../types/task'
import Modal from '../components/Modal'

export default function ProjectsPages() {
    const [projects, setProjects] = useState<Project[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [isSaving, setIsSaving] = useState(false)
    const [deletingId, setDeletingId] = useState<string | null>(null)

    const [editingProject, setEditingProject] = useState<Project |null>(null)
    const [showForm, setShowForm] = useState(false)
    const [name, setName] = useState('')
    const [description, setDescription] = useState('')

    const [error, setError] = useState<string | null>(null)
    const [success, setSuccess] = useState<string | null>(null)

    const [initialFormValues, setInitialFormValues] = useState({
        name: '',
        description: '',
    })
    const [showDiscardConfirmation, setShowDiscardConfirmation] = useState(false)

    const [projectToDelete, setProjectToDelete] = useState<Project| null>(null)

    async function loadProjects() {
        try {
            setError(null)
            const data = await getProjects()
            setProjects(data)
        } catch {
            setError('No se pudieron cargar los proyectos.')
        } finally {
            setIsLoading(false)
        }
    }

    useEffect(() => {
        const controller = new AbortController()

        getProjects({ signal: controller.signal })
            .then((data) => {
                if (!controller.signal.aborted) {
                    setProjects(data)
                }
            })
            .catch(() => {
                if (!controller.signal.aborted) {
                    setError('No se pudieron cargar los proyectos.')
                }
            })
            .finally(() => {
                if (!controller.signal.aborted) {
                    setIsLoading(false)
                }
            })

        return () => controller.abort()
    }, [])

    function openCreateForm() {
        setEditingProject(null)
        setName('')
        setDescription('')
        setInitialFormValues({
            name: '',
            description: '',
        })
        setShowDiscardConfirmation(false)
        setError(null)
        setSuccess(null)
        setShowForm(true)
    }

    function openEditForm(project: Project) {
        setEditingProject(project)
        setName(project.name)
        setDescription(project.description ?? '')
        setInitialFormValues({
            name: project.name,
            description: project.description ?? '',
        })
        setShowDiscardConfirmation(false)
        setError(null)
        setSuccess(null)
        setShowForm(true)
    }

    function closeForm() {
        setShowForm(false)
        setShowDiscardConfirmation(false)
        setEditingProject(null)
        setName('')
        setDescription('')
        setInitialFormValues({
            name: '',
            description: '',
        })
    }

    async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault()

        const trimmedName = name.trim()
        const trimmedDescription = description.trim()

        if (!trimmedName) {
            setError('Name for the project is required.')
            return
        }

        setIsSaving(true)
        setError(null)
        setSuccess(null)

        try {
            const input = {
                name: trimmedName,
                description: trimmedDescription || undefined,
            }

            if (editingProject) {
                await updateProject(editingProject.id, input)
                setSuccess('project updated successfully.')
            } else {
                await createProject(input)
                setSuccess('Project created successfully')
            }

            closeForm()
            await loadProjects()
        } catch {
            setError(
                editingProject
                    ? 'Porject cannot be updated'
                    : 'Project cannot be created',
            )
        } finally {
            setIsSaving(false)
        }
    }
    
    async function handleDelete(project: Project) {
        setDeletingId(project.id)
        setError(null)
        setSuccess(null)

        try {
            await deleteProject(project.id)

            setProjects((current) =>
                current.filter((item) => item.id !== project.id),
            )

            setSuccess('Project deleted successfully')
            setProjectToDelete(null)

            if (editingProject?.id === project.id) {
                closeForm()
            }
        } catch {
            setError('Failed to delete the project.')
            setProjectToDelete(null)
        } finally {
            setDeletingId(null)
        }
    }

    const hasUnsavedChanges = 
        name !== initialFormValues.name ||
        description !== initialFormValues.description
    
    function requestCloseForm() {
        if (isSaving) return

        if (hasUnsavedChanges) {
            setShowDiscardConfirmation(true)
            return
        }

        closeForm()
    }

    function discardFormChanges() {
        setShowDiscardConfirmation(false)
        closeForm()
    }

    return (
        <main className="main-content">
            <div className='page-content'>
                <header className="projects-page-header">
                    <div className="projects-page-heading">
                        <h1>Projects</h1>
                        <p>Manage and organize your projects.</p>
                    </div>

                    <button type='button' className="primary-button" onClick={openCreateForm}>
                        New Project
                    </button>
                </header>

                <div className="page-content">
                    {error && <p role="alert">{error}</p>}
                    {success && <p role="status">{success}</p>}

                    <Modal
                        isOpen={showForm}
                        onClose={requestCloseForm}
                        title={
                            showDiscardConfirmation
                                ? 'Discard changes?'
                                : editingProject
                                    ? 'Edit project'
                                    : 'Create proejct'
                        }
                        size='medium'
                        isDismissible={!isSaving}
                    >
                        {showDiscardConfirmation ? (
                            <div className='form-actions'>
                                <p>
                                    You have unsaved changes. Are you sure you want to
                                    discard them?
                                </p>

                                <button
                                    type='button'
                                    onClick={discardFormChanges}
                                >
                                    Discard changes
                                </button>

                                <button
                                    type='button'
                                    onClick={() => setShowDiscardConfirmation(false)}
                                >
                                    Keep editing
                                </button>
                            </div>
                        ) : (
                            <form className="modal-form" onSubmit={handleSubmit}>
                                <div className="task-form-field">
                                    <label htmlFor="project-name">Name</label>
                                    <input
                                        id="project-name"
                                        value={name}
                                        onChange={(event) => setName(event.target.value)}
                                        maxLength={120}
                                        required
                                    />
                                </div>

                                <div className="task-form-field">
                                    <label htmlFor="project-description">
                                        Description
                                    </label>
                                    <textarea
                                        id="project-description"
                                        value={description}
                                        onChange={(event) =>
                                            setDescription(event.target.value)
                                        }
                                        maxLength={2000}
                                    />
                                </div>

                                {error && <p role="alert">{error}</p>}

                                <div className="form-actions">
                                    <button
                                        type="submit"
                                        className="action-button action-button--primary"
                                        disabled={isSaving}>
                                        {isSaving
                                            ? 'Saving...'
                                            : editingProject
                                                ? 'Save changes'
                                                : 'Create project'}
                                    </button>

                                    <button
                                        type="button"
                                        className="action-button action-button--secondary"
                                        onClick={requestCloseForm}
                                        disabled={isSaving}
                                    >
                                        Cancel
                                    </button>
                                </div>
                            </form>
                        )}
                    </Modal>

                    <Modal
                        isOpen={projectToDelete !== null}
                        onClose={() => {
                            if (deletingId === null) {
                                setProjectToDelete(null)
                            }
                        }}
                        title='Delete project?'
                        size='small'
                        isDismissible={deletingId === null}
                    >
                        {projectToDelete && (
                            <div className='modal-form'>
                                <p>
                                    Are you sure you want to delete{' '}
                                    <strong>{projectToDelete.name}</strong>?
                                    This action cannot be undone.
                                </p>

                                <div className='form-actions'>
                                    <button
                                        type='button'
                                        className='action-button action-button--delete'
                                        onClick={() => void handleDelete(projectToDelete)}
                                        disabled={deletingId !== null}
                                    >
                                        {deletingId === projectToDelete.id
                                            ? 'Deleting...'
                                            : 'Delete project'}
                                    </button>

                                    <button
                                        type='button'
                                        className='action-button action-button--secondary'
                                        onClick={() => setProjectToDelete(null)}
                                        disabled={deletingId !== null}
                                    >
                                        Cancel
                                    </button>
                                </div>
                            </div>
                        )}
                    </Modal>

                    <section aria-label="Projects list">
                        {isLoading && (
                            <p role="status">Loading projects...</p>
                        )}

                        {!isLoading && !error && projects.length === 0 && (
                            <p>
                                You don't have proyects yet. When you create a proyect,
                                it should appear here. 
                            </p>
                        )}

                        {!isLoading && !error && projects.length > 0 && (
                            <div className="projects-grid">
                                {projects.map((project) => (
                                    <article
                                        className="project-card"
                                        key={project.id}
                                    >
                                        <h2 className="project-card-title">{project.name}</h2>

                                        <p className="project-card-description">
                                            {project.description ||
                                                'N/A description.'}
                                        </p>

                                        <small className="project-card-meta">
                                            Created at {' '}
                                            {new Date(
                                                project.createdAt,
                                            ).toLocaleDateString()}
                                        </small>

                                        <div className="project-card-actions">
                                            <Link
                                                to={`/app/projects/${project.id}`}
                                            >
                                                View project
                                            </Link>

                                            <div className="project-card-actions-right">
                                                <button
                                                    type="button"
                                                    className='action-button action-button--edit'
                                                    onClick={() =>
                                                        openEditForm(project)
                                                    }
                                                >
                                                    Edit
                                                </button>

                                                <button
                                                    type="button"
                                                    className='action-button action-button--delete'
                                                    onClick={() =>
                                                        setProjectToDelete(project)
                                                    }
                                                    disabled={
                                                        deletingId === project.id
                                                    }
                                                >
                                                    {deletingId === project.id
                                                        ? 'Deleting...'
                                                        : 'Delete'}
                                                </button>
                                            </div>
                                        </div>
                                    </article>
                                ))}
                            </div>
                        )}
                    </section>
                </div>
            </div>
        </main>
    )
}