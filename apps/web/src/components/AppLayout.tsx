
import {
    LayoutDashboard,
    FolderKanban,
    CheckSquare,
    LogOut,
    Moon,
    Sun,
    Settings,
    ChevronUp,
} from 'lucide-react'
import {
    useEffect,
    useRef,
    useState,
    type RefObject,
} from 'react'
import {
    Link,
    NavLink,
    Outlet,
    useLocation,
    useNavigate,
} from 'react-router'
import { useAuth } from '../contexts/useAuth'
import '../App.css'
import { apiUrl } from '../lib/api-url'

type HealthResponse = {
    status: string
    service: string
    timestamp: string
}

export default function AppLayout() {
    const { user, signOut } = useAuth()
    const navigate = useNavigate()
    const location = useLocation()

    const breadcrumb = location.pathname.startsWith('/app/projects/')
        ? 'Personal Space / Projects / Project Details'
        : location.pathname === '/app/projects'
          ? 'Personal Space / Projects'
          : location.pathname === '/app/tasks'
            ? 'Personal Space / Tasks'
            : 'Personal Space / Dashboard'

    const [isSigningOut, setIsSigningOut] = useState(false)
    const [signOutError, setSignOutError] = useState('')
    const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false)
    const [health, setHealth] = useState<HealthResponse | null>(null)
    const [apiError, setApiError] = useState(false)
    const [theme, setTheme] = useState<'light' | 'dark'>(() => {
        const savedTheme = localStorage.getItem('taskflow-theme')
        return savedTheme === 'dark' ? 'dark' : 'light'
    })

    const desktopAccountRef = useRef<HTMLDivElement>(null)
    const mobileAccountRef = useRef<HTMLDivElement>(null)
    const desktopTriggerRef = useRef<HTMLButtonElement>(null)
    const mobileTriggerRef = useRef<HTMLButtonElement>(null)

    useEffect(() => {
        document.documentElement.dataset.theme = theme
        localStorage.setItem('taskflow-theme', theme)
    }, [theme])

    useEffect(() => {
        const controller = new AbortController()

        async function checkApi() {
            try {
                const response = await fetch(apiUrl('/health'), {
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

    useEffect(() => {
        function handlePointerDown(event: PointerEvent) {
            const target = event.target

            if (!(target instanceof Node)) {
                return
            }

            const clickedInsideDesktop =
                desktopAccountRef.current?.contains(target)
            const clickedInsideMobile =
                mobileAccountRef.current?.contains(target)

            if (!clickedInsideDesktop && !clickedInsideMobile) {
                setIsAccountMenuOpen(false)
            }
        }

        function handleKeyDown(event: KeyboardEvent) {
            if (event.key === 'Escape' && isAccountMenuOpen) {
                setIsAccountMenuOpen(false)

                const isMobile = window.matchMedia(
                    '(max-width: 700px)',
                ).matches

                requestAnimationFrame(() => {
                    if (isMobile) {
                        mobileTriggerRef.current?.focus()
                    } else {
                        desktopTriggerRef.current?.focus()
                    }
                })
            }
        }

        document.addEventListener('pointerdown', handlePointerDown)
        document.addEventListener('keydown', handleKeyDown)

        return () => {
            document.removeEventListener('pointerdown', handlePointerDown)
            document.removeEventListener('keydown', handleKeyDown)
        }
    }, [isAccountMenuOpen])

    function toggleAccountMenu() {
        setIsAccountMenuOpen((isOpen) => !isOpen)
        setSignOutError('')
    }

    function toggleTheme() {
        setTheme((current) => (current === 'light' ? 'dark' : 'light'))
    }

    async function handleSignOut() {
        setIsSigningOut(true)
        setSignOutError('')

        try {
            await signOut()
            setIsAccountMenuOpen(false)
            navigate('/', { replace: true })
        } catch (error) {
            console.error('Unable to sign out:', error)
            setSignOutError('Unable to sign out. Please try again.')
        } finally {
            setIsSigningOut(false)
        }
    }

    function renderAccountMenu(
        triggerRef: RefObject<HTMLButtonElement | null>,
    ) {
        return (
            <>
                <button
                    ref={triggerRef}
                    type="button"
                    className="account-avatar-button"
                    aria-label="Open account menu"
                    aria-haspopup="true"
                    aria-expanded={isAccountMenuOpen}
                    title={user?.email ?? 'My account'}
                    onClick={toggleAccountMenu}
                >
                    <span className="account-avatar" aria-hidden="true">
                        {(user?.email?.[0] ?? 'U').toUpperCase()}
                    </span>
                    <ChevronUp
                        className={`account-chevron ${
                            isAccountMenuOpen ? 'is-open' : ''
                        }`}
                        size={15}
                        aria-hidden="true"
                    />
                </button>

                {isAccountMenuOpen && (
                    <div className="account-menu" aria-label="Account menu">
                        <div className="account-menu-user">
                            <span className="account-menu-avatar" aria-hidden="true">
                                {(user?.email?.[0] ?? 'U').toUpperCase()}
                            </span>
                            <div className="account-menu-user-copy">
                                <strong>My account</strong>
                                <span title={user?.email ?? ''}>
                                    {user?.email ?? 'Signed in'}
                                </span>
                            </div>
                        </div>

                        <div className="account-menu-divider" />

                        <p className="account-menu-section-label">
                            APPEARANCE
                        </p>

                        <button
                            type="button"
                            className="account-menu-item"
                            onClick={toggleTheme}
                        >
                            {theme === 'light' ? (
                                <Moon size={17} aria-hidden="true" />
                            ) : (
                                <Sun size={17} aria-hidden="true" />
                            )}
                            <span>
                                {theme === 'light' ? 'Dark theme' : 'Light theme'}
                            </span>
                        </button>

                        <button
                            type="button"
                            className="account-menu-item account-menu-settings"
                            disabled
                            title="Settings will be available in a future update"
                        >
                            <Settings size={17} aria-hidden="true" />
                            <span>Settings</span>
                            <small>Soon</small>
                        </button>

                        <div className="account-menu-divider" />

                        <button
                            type="button"
                            className="account-menu-item account-menu-signout"
                            onClick={() => void handleSignOut()}
                            disabled={isSigningOut}
                        >
                            <LogOut size={17} aria-hidden="true" />
                            <span>
                                {isSigningOut ? 'Signing out...' : 'Sign out'}
                            </span>
                        </button>

                        {signOutError && (
                            <p className="account-menu-error" role="alert">
                                {signOutError}
                            </p>
                        )}
                    </div>
                )}
            </>
        )
    }

    return (
        <div className="app-shell">
            <aside className="sidebar">
                <div className="workspace-header">
                    <Link className="brand-link" to="/app">
                        <span className="brand-mark" aria-hidden="true">
                            T
                        </span>

                        <span className="brand-copy">
                            <span className="brand-name">Reson</span>
                            <span className="workspace-name">
                                Personal space
                            </span>
                        </span>
                    </Link>

                    <div
                        className="account-menu-wrapper account-menu-mobile"
                        ref={mobileAccountRef}
                    >
                        {renderAccountMenu(mobileTriggerRef)}
                    </div>
                </div>

                <p className="nav-label">WORKSPACE</p>

                <nav className="navigation" aria-label="Main navigation">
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

                    <div
                        className="account-menu-wrapper account-menu-desktop"
                        ref={desktopAccountRef}
                    >
                        {renderAccountMenu(desktopTriggerRef)}
                    </div>

                    <p className="version-label">Reson · MVP v0.1</p>
                </div>
            </aside>

            <div className="app-main">
                <header className="topbar">
                    <span className="breadcrumb">{breadcrumb}</span>
                </header>

                <Outlet context={{ health }} />
            </div>
        </div>
    )
}
