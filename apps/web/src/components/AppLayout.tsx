
import {
    LayoutDashboard,
    FolderKanban,
    CheckSquare,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router'
import '../App.css'

type HealthResponse = {
    status: string
    service: string
    timestamp: string
}

export default function AppLayout() {
    const [health, setHealth] = useState<HealthResponse | null>(null)
    const [apiError, setApiError] = useState(false)
    const [theme, setTheme] = useState<'light' | 'dark'>(() => {
        const savedTheme = localStorage.getItem('taskflow-theme')
        return savedTheme === 'dark' ? 'dark' : 'light'
    })

    useEffect(() => {
        document.documentElement.dataset.theme = theme
        localStorage.setItem('taskflow-theme', theme)
    }, [theme])

    useEffect(() => {
        const controller = new AbortController()

        async function checkApi() {
            try {
                const response = await fetch('/api/health', {
                    signal: controller.signal,
                })

                if (!response.ok) {
                    throw new Error(`HTTP ${response.status}`)
                }

                const data: HealthResponse = await response.json()
                setHealth(data)
                setApiError(false)
            } catch {
                if (!controller.signal.aborted) {
                    setApiError(true)
                }
            }
        }

        void checkApi()
        return () => controller.abort()
    }, [])

    const themeLabel =
        theme === 'light'
            ? 'Cambiar a tema oscuro'
            : 'Cambiar a tema claro'

    return (
        <div className="app-shell">
            <aside className="sidebar">
                <div className="workspace-header">
                    <Link className="brand-link" to="/app">
                        <span className="brand-mark" aria-hidden="true">
                            T
                        </span>

                        <span className="brand-copy">
                            <span className="brand-name">TaskFlow</span>
                            <span className="workspace-name">
                                Personal space
                            </span>
                        </span>
                    </Link>

                    <button
                        type="button"
                        className="theme-toggle"
                        aria-label={themeLabel}
                        title={themeLabel}
                        onClick={() =>
                            setTheme((current) =>
                                current === 'light' ? 'dark' : 'light'
                            )
                        }
                    >
                        <span aria-hidden="true">
                            {theme === 'light' ? '☾' : '☀'}
                        </span>
                    </button>
                </div>

                <p className="nav-label">WORKSPACE</p>

                <nav
                    className="navigation"
                    aria-label="Navegación principal"
                >
                    <NavLink
                        to="/app"
                        end
                        className={({ isActive }) =>
                            `nav-item${isActive ? ' active' : ''}`
                        }
                    >
                        <LayoutDashboard
                            className="nav-icon"
                            size={18}
                            strokeWidth={1.8}
                            aria-hidden="true"
                        />
                        <span className="nav-text">Dashboard</span>
                    </NavLink>

                    <NavLink
                        to="/app/projects"
                        className={({ isActive }) =>
                            `nav-item${isActive ? ' active' : ''}`
                        }
                    >
                        <FolderKanban
                            className="nav-icon"
                            size={18}
                            strokeWidth={1.8}
                            aria-hidden="true"
                        />
                        <span className="nav-text">Projects</span>
                    </NavLink>

                    <NavLink
                        to="/app/tasks"
                        end
                        className={({ isActive }) =>
                            `nav-item${isActive ? ' active' : ''}`
                        }
                    >
                        <CheckSquare
                            className="nav-icon"
                            size={18}
                            strokeWidth={1.8}
                            aria-hidden="true"
                        />
                        <span className="nav-text">Tasks</span>
                    </NavLink>
                </nav>

                <div className="sidebar-bottom">
                    <div className="api-indicator">
                        <span
                            className={`status-dot ${
                                health
                                    ? 'online'
                                    : apiError
                                      ? 'offline'
                                      : ''
                            }`}
                        />

                        <div>
                            <strong>API Status</strong>
                            <small>
                                {health
                                    ? 'Connected'
                                    : apiError
                                      ? 'Not connected'
                                      : 'Checking...'}
                            </small>
                        </div>
                    </div>

                    <p className="version-label">TaskFlow · MVP v0.1</p>
                </div>
            </aside>

            <Outlet context={{ health }} />
        </div>
    )
}
