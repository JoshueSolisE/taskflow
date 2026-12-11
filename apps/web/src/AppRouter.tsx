import { Link, Navigate, Route, Routes } from 'react-router'
import App from './App'
import AppLayout from './components/AppLayout'
import LandingPage from './pages/LandingPage'
import ProjectsPage from './pages/ProjectsPage'
import ProjectDetailsPage from './pages/ProjectDetailsPage'
import TasksPage from './pages/TasksPage'

export default function AppRouter() {
    return (
        <Routes>
            <Route path="/" element={<LandingPage />} />

            <Route path="/login" element={<AccessPlaceholder mode="login" />} />
            <Route path="/signup" element={<AccessPlaceholder mode="signup" />} />

            <Route path="/app" element={<AppLayout />}>
                <Route index element={<App />} />
                <Route path="projects" element={<ProjectsPage />} />
                <Route
                    path="projects/:projectId"
                    element={<ProjectDetailsPage />}
                />
                <Route path="tasks" element={<TasksPage />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
    )
}

function AccessPlaceholder({ mode }: { mode: 'login' | 'signup' }) {
    const isLogin = mode === 'login'

    return (
        <main style={{
            minHeight: '100vh',
            display: 'grid',
            placeItems: 'center',
            padding: '24px',
            textAlign: 'center',
        }}>
            <div>
                <h1>{isLogin ? 'Welcome back' : 'Create your account'}</h1>
                <p>
                    {isLogin
                        ? 'Secure sign-in for TaskFlow is coming next.'
                        : 'Account registration for TaskFlow is coming next.'}
                </p>
                <Link to="/" style={{ color: '#5b5bd6', fontWeight: 600 }}>
                    Back to home
                </Link>
            </div>
        </main>
    )
}
