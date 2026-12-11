
import {
    ArrowRight,
    CalendarDays,
    CheckCircle2,
    FolderKanban,
    LayoutDashboard,
    ListTodo,
    ShieldCheck,
} from 'lucide-react'
import { Link } from 'react-router'
import './LandingPage.css'

const features = [
    {
        icon: LayoutDashboard,
        title: 'Your work at a glance',
        description:
            'See your priorities, upcoming deadlines, and progress in one clear dashboard.',
    },
    {
        icon: FolderKanban,
        title: 'Projects that stay organized',
        description:
            'Keep projects and their tasks together, with the details you need close at hand.',
    },
    {
        icon: ListTodo,
        title: 'A Kanban board that flows',
        description:
            'Move tasks between statuses and keep track of what is next.',
    },
]

export default function LandingPage() {
    return (
        <main className="landing-page">
            <header className="landing-header">
                <Link className="landing-brand" to="/" aria-label="TaskFlow home">
                    <span className="landing-brand-mark">T</span>
                    <span>TaskFlow</span>
                </Link>

                <nav className="landing-nav" aria-label="Main navigation">
                    <a href="#features">Features</a>
                    <Link className="landing-login" to="/login">
                        Log in
                    </Link>
                    <Link className="landing-nav-cta" to="/signup">
                        Get started <ArrowRight size={16} />
                    </Link>
                </nav>
            </header>

            <section className="landing-hero">
                <div className="landing-hero-copy">
                    <span className="landing-eyebrow">
                        <span className="landing-eyebrow-dot" />
                        A clearer way to get things done
                    </span>

                    <h1>
                        Make space for
                        <span> meaningful work.</span>
                    </h1>

                    <p className="landing-hero-description">
                        Bring your projects, tasks, and priorities together.
                        Plan your work, track your progress, and move forward
                        with confidence.
                    </p>

                    <div className="landing-hero-actions">
                        <Link className="landing-primary-button" to="/signup">
                            Create your account
                            <ArrowRight size={17} />
                        </Link>
                        <Link className="landing-secondary-button" to="/login">
                            I already have an account
                        </Link>
                    </div>

                    <div className="landing-trust-note">
                        <ShieldCheck size={17} />
                        <span>A focused workspace for your next big idea.</span>
                    </div>
                </div>

                <div className="landing-preview" aria-label="TaskFlow dashboard preview">
                    <div className="preview-window">
                        <div className="preview-topbar">
                            <div className="preview-window-dots">
                                <span />
                                <span />
                                <span />
                            </div>
                            <span className="preview-window-title">Your workspace</span>
                            <span className="preview-avatar">U</span>
                        </div>

                        <div className="preview-content">
                            <div className="preview-greeting">
                                <div>
                                    <span className="preview-overline">YOUR OVERVIEW</span>
                                    <h2>Good things take focus.</h2>
                                    <p>Here’s what’s happening with your work.</p>
                                </div>
                                <CalendarDays size={22} />
                            </div>

                            <div className="preview-stats">
                                <div className="preview-stat">
                                    <span>Pending</span>
                                    <strong>08</strong>
                                    <small>Tasks to tackle</small>
                                </div>
                                <div className="preview-stat">
                                    <span>In progress</span>
                                    <strong>04</strong>
                                    <small>Moving forward</small>
                                </div>
                                <div className="preview-stat">
                                    <span>Completed</span>
                                    <strong>12</strong>
                                    <small>Nice progress</small>
                                </div>
                            </div>

                            <div className="preview-task-heading">
                                <strong>Today’s focus</strong>
                                <span>Preview</span>
                            </div>

                            <div className="preview-task">
                                <span className="preview-task-check">
                                    <CheckCircle2 size={17} />
                                </span>
                                <span className="preview-task-copy">
                                    <strong>Plan the next milestone</strong>
                                    <small>Product development</small>
                                </span>
                                <span className="preview-priority">High</span>
                            </div>

                            <div className="preview-task">
                                <span className="preview-task-check preview-task-empty">
                                    <CheckCircle2 size={17} />
                                </span>
                                <span className="preview-task-copy">
                                    <strong>Review project progress</strong>
                                    <small>Weekly planning</small>
                                </span>
                                <span className="preview-priority preview-priority-medium">
                                    Medium
                                </span>
                            </div>

                            <div className="preview-progress">
                                <div className="preview-progress-label">
                                    <span>Weekly progress</span>
                                    <strong>68%</strong>
                                </div>
                                <div className="preview-progress-track">
                                    <span />
                                </div>
                            </div>
                        </div>
                    </div>
                    <div className="preview-decoration preview-decoration-one" />
                    <div className="preview-decoration preview-decoration-two" />
                </div>
            </section>

            <section className="landing-features" id="features">
                <div className="landing-section-heading">
                    <span className="landing-eyebrow">BUILT FOR CLARITY</span>
                    <h2>Everything in its right place.</h2>
                    <p>
                        Less time organizing your tools. More time making
                        meaningful progress.
                    </p>
                </div>

                <div className="landing-feature-grid">
                    {features.map(({ icon: Icon, title, description }) => (
                        <article className="landing-feature-card" key={title}>
                            <span className="landing-feature-icon">
                                <Icon size={22} />
                            </span>
                            <h3>{title}</h3>
                            <p>{description}</p>
                        </article>
                    ))}
                </div>
            </section>

            <section className="landing-bottom-cta">
                <div>
                    <h2>Ready to find your flow?</h2>
                    <p>Create your workspace and take the next step.</p>
                </div>
                <Link className="landing-primary-button" to="/signup">
                    Get started <ArrowRight size={17} />
                </Link>
            </section>

            <footer className="landing-footer">
                <Link className="landing-brand landing-footer-brand" to="/">
                    <span className="landing-brand-mark">T</span>
                    <span>TaskFlow</span>
                </Link>
                <span>Organize your work. Keep moving forward.</span>
                <span>TaskFlow · MVP</span>
            </footer>
        </main>
    )
}
