import { useEffect, useState, type FormEvent } from 'react'
import { ArrowLeft, ArrowRight, CheckCircle2, Eye, EyeOff } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router'
import { useAuth } from '../contexts/useAuth'
import { supabase } from '../lib/supabase'
import './AccessPage.css'

interface AccessPageProps {
    mode: 'login' | 'signup'
}

export default function AccessPage({ mode }: AccessPageProps) {
    const isLogin = mode === 'login'
    const navigate = useNavigate()
    const { user, isLoading: isAuthLoading } = useAuth()

    const location = useLocation()

    const from = (
        location.state as { from?: { pathname?: string } } | null
    )?.from?.pathname

    const redirectTo =
        from?.startsWith('/app') ? from : '/app'

    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')
    const [showPassword, setShowPassword] = useState(false)
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [errorMessage, setErrorMessage] = useState('')
    const [successMessage, setSuccessMessage] = useState('')

    useEffect(() => {
        if (!isAuthLoading && user) {
            navigate(isLogin ? redirectTo : '/app', {
                replace: true,
            })
        }
    }, [isAuthLoading, user, navigate, isLogin, redirectTo])

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        setErrorMessage('')
        setSuccessMessage('')

        const normalizedEmail = email.trim()

        if (!normalizedEmail) {
            setErrorMessage('Enter your email address.')
            return
        }

        if (!password) {
            setErrorMessage('Enter your password.')
            return
        }

        if (!isLogin && password.length < 8) {
            setErrorMessage('Your password must contain at least 8 characters.')
            return
        }

        if (!isLogin && password !== confirmPassword) {
            setErrorMessage('Your passwords do not match.')
            return
        }

        setIsSubmitting(true)

        try {
            if (isLogin) {
                const { error } = await supabase.auth.signInWithPassword({
                    email: normalizedEmail,
                    password,
                })

                if (error) throw error

                navigate(redirectTo, { replace: true })
                return
            }

            const { data, error } = await supabase.auth.signUp({
                email: normalizedEmail,
                password,
                options: {
                    emailRedirectTo: `${window.location.origin}/login`,
                },
            })

            if (error) throw error

            if (data.session) {
                navigate('/app', { replace: true })
                return
            }

            setSuccessMessage(
                'Your account has been created. Check your email for a confirmation link before signing in.',
            )
            setPassword('')
            setConfirmPassword('')
        } catch (error: unknown) {
            const message =
                error instanceof Error ? error.message : ''

            setErrorMessage(
                message || 'Something went wrong. Please try again.',
            )
        } finally {
            setIsSubmitting(false)
        }
    }

    if (isAuthLoading || user) {
        return (
            <main className="access-loading" aria-live="polite">
                <span className="access-spinner" />
                <p>Loading your workspace...</p>
            </main>
        )
    }

    return (
        <main className="access-page">
            <div className="access-shell">
                <Link className="access-brand" to="/" aria-label="TaskFlow home">
                    <span className="access-brand-mark">T</span>
                    <span>TaskFlow</span>
                </Link>

                <section className="access-card">
                    <Link className="access-back-link" to="/">
                        <ArrowLeft size={16} />
                        Back to home
                    </Link>

                    <div className="access-heading">
                        <span className="access-eyebrow">
                            {isLogin ? 'WELCOME BACK' : 'GET STARTED'}
                        </span>
                        <h1>
                            {isLogin
                                ? 'Welcome back.'
                                : 'Create your account.'}
                        </h1>
                        <p>
                            {isLogin
                                ? 'Sign in to continue organizing your work.'
                                : 'Set up your account and bring your work together.'}
                        </p>
                    </div>

                    <form className="access-form" onSubmit={handleSubmit}>
                        <div className="access-field">
                            <label htmlFor="access-email">Email address</label>
                            <input
                                id="access-email"
                                type="email"
                                autoComplete="email"
                                placeholder="you@example.com"
                                value={email}
                                onChange={(event) => setEmail(event.target.value)}
                                required
                            />
                        </div>

                        <div className="access-field">
                            <label htmlFor="access-password">Password</label>
                            <div className="access-password-wrapper">
                                <input
                                    id="access-password"
                                    type={showPassword ? 'text' : 'password'}
                                    autoComplete={
                                        isLogin ? 'current-password' : 'new-password'
                                    }
                                    placeholder={
                                        isLogin
                                            ? 'Enter your password'
                                            : 'At least 8 characters'
                                    }
                                    value={password}
                                    onChange={(event) => setPassword(event.target.value)}
                                    minLength={isLogin ? undefined : 8}
                                    required
                                />
                                <button
                                    className="access-password-toggle"
                                    type="button"
                                    onClick={() => setShowPassword((current) => !current)}
                                    aria-label={
                                        showPassword ? 'Hide password' : 'Show password'
                                    }
                                >
                                    {showPassword
                                        ? <EyeOff size={18} />
                                        : <Eye size={18} />}
                                </button>
                            </div>
                        </div>

                        {!isLogin && (
                            <div className="access-field">
                                <label htmlFor="access-confirm-password">
                                    Confirm password
                                </label>
                                <input
                                    id="access-confirm-password"
                                    type={showPassword ? 'text' : 'password'}
                                    autoComplete="new-password"
                                    placeholder="Enter your password again"
                                    value={confirmPassword}
                                    onChange={(event) =>
                                        setConfirmPassword(event.target.value)
                                    }
                                    minLength={8}
                                    required
                                />
                            </div>
                        )}

                        {errorMessage && (
                            <p className="access-message access-error" role="alert">
                                {errorMessage}
                            </p>
                        )}

                        {successMessage && (
                            <p className="access-message access-success" role="status">
                                <CheckCircle2 size={18} />
                                <span>{successMessage}</span>
                            </p>
                        )}

                        <button
                            className="access-submit"
                            type="submit"
                            disabled={isSubmitting}
                        >
                            {isSubmitting
                                ? 'Please wait...'
                                : isLogin
                                    ? 'Sign in'
                                    : 'Create account'}
                            {!isSubmitting && <ArrowRight size={17} />}
                        </button>
                    </form>

                    <div className="access-switch">
                        {isLogin ? (
                            <>
                                Don’t have an account?{' '}
                                <Link to="/signup">Create one</Link>
                            </>
                        ) : (
                            <>
                                Already have an account?{' '}
                                <Link to="/login">Sign in</Link>
                            </>
                        )}
                    </div>
                </section>

                <p className="access-footer">
                    Organize your work. Keep moving forward.
                </p>
            </div>
        </main>
    )
}
