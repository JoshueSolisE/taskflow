import { Navigate, Route, Routes } from 'react-router'
import App from './App'
import AppLayout from './components/AppLayout'
import ProtectedRoute from './components/ProtectedRoute'
import AccessPage from './pages/AccessPage'
import LandingPage from './pages/LandingPage'
import ProjectsPage from './pages/ProjectsPage'
import ProjectDetailsPage from './pages/ProjectDetailsPage'
import TasksPage from './pages/TasksPage'

export default function AppRouter() {
    return (
        <Routes>
            {/* Rutas públicas */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<AccessPage mode="login" />} />
            <Route path="/signup" element={<AccessPage mode="signup" />} />

            {/* Rutas protegidas */}
            <Route element={<ProtectedRoute />}>
                <Route path="/app" element={<AppLayout />}>
                    <Route index element={<App />} />
                    <Route path="projects" element={<ProjectsPage />} />
                    <Route
                        path="projects/:projectId"
                        element={<ProjectDetailsPage />}
                    />
                    <Route path="tasks" element={<TasksPage />} />
                </Route>
            </Route>

            {/* Ruta desconocida */}
            <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
    )
}
