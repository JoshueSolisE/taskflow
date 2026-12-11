import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import './Calendar.css'

export type CalendarTask = {
    id: string;
    title: string;
    dueDateISO: string;
    status: "Pending" | "In Progress" | "Done";
};

type CalendarProps = {
    tasks: CalendarTask[];
    onCreateTask: (dateISO: string) => void;
    onSelectTask: (taskId: string) => void;
};

function toDateISO(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function formatMonth(date: Date): string {
    return new Intl.DateTimeFormat("en-US", {
        month: "long",
        year: "numeric",
    }).format(date);
}

function formatSelectedDate(dateISO: string): string {
    const [year, month, day] = dateISO.split("-").map(Number);

    return new Intl.DateTimeFormat("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
    }).format(new Date(year, month - 1, day));
}

export default function Calendar({
    tasks,
    onCreateTask,
    onSelectTask,
}: CalendarProps) {
    const todayISO = toDateISO(new Date());

    const [visibleMonth, setVisibleMonth] = useState(
        () => new Date(new Date().getFullYear(), new Date().getMonth(), 1),
    );

    const [selectedDate, setSelectedDate] = useState(todayISO);

    const calendarDays = useMemo(() => {
        const firstDay = new Date(
            visibleMonth.getFullYear(),
            visibleMonth.getMonth(),
            1,
        );

        const offset = (firstDay.getDay() + 6) % 7;

        const gridStart = new Date(
            firstDay.getFullYear(),
            firstDay.getMonth(),
            1 - offset,
        );

        return Array.from({ length: 42 }, (_, index) => {
            const date = new Date(gridStart);
            date.setDate(gridStart.getDate() + index);

            return {
                date, 
                dateISO: toDateISO(date),
                isCurrentMonth: date.getMonth() === visibleMonth.getMonth(),
            };
        });
    }, [visibleMonth]);

    const selectedTasks = tasks.filter(
        (task) => task.dueDateISO === selectedDate,
    );

    function changeMonth(offset: number) {
        setVisibleMonth(
            (current) => 
                new Date(
                    current.getFullYear(),
                    current.getMonth() + offset,
                    1,
                ),
        );
    }

    return (
        <section className='calendar-section' aria-label='Task calendar'>
            <div className='calendar-panel'>
                <div className='calendar-header'>
                    <div>
                        <h2>Calendar</h2>
                        <p className='muted'>
                            Plan and keep track of your tasks.
                        </p>
                    </div>

                    <div className="calendar-month-navigation">
                        <button
                            type='button'
                            className="calendar-nav-button"
                            onClick={() => changeMonth(-1)}
                            aria-label='Previous month'
                        >
                            <ChevronLeft size={18}/>
                        </button>

                        <strong className="calendar-month-label">
                            {formatMonth(visibleMonth)}
                        </strong>

                        <button
                            type='button'
                            className="calendar-nav-button"
                            onClick={() => changeMonth(1)}
                            aria-label='Next-month'
                        >
                            <ChevronRight size={18}/>
                        </button>
                    </div>
                </div>


                <div className="calendar-grid" role='grid' aria-label={formatMonth(visibleMonth)}>
                    {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(
                        (day) => (
                            <div className="calendar-weekday" role='columnheader' key={day}>
                                {day}
                            </div> 
                        ),
                    )}

                    {calendarDays.map(({ date, dateISO, isCurrentMonth }) => {
                        const dayTasks = tasks.filter(
                            (task) => task.dueDateISO === dateISO,
                        );

                        const isSelected = dateISO === selectedDate;
                        const isToday = dateISO === todayISO;

                        return(
                            <button
                                type='button'
                                role='gridcell'
                                key={dateISO}
                                className={[
                                    "calendar-day",
                                    !isCurrentMonth && 'calendar-day--outside',
                                    isSelected && 'calendar-day--selected',
                                    isToday && 'calendar-day--today',
                                    dayTasks.length > 0 && 'calendar-day--has-tasks',
                                ]
                                    .filter(Boolean)
                                    .join(" ")}
                                aria-label={`${formatSelectedDate(dateISO)}${dayTasks.length ? `, ${dayTasks.length} tasks` : ""}`}
                                aria-pressed={isSelected}
                                onClick={() => setSelectedDate(dateISO)}
                            >
                                <span className="calendar-day-number">
                                    {date.getDate()}
                                </span>

                                {dayTasks.length > 0 && (
                                    <span
                                        className="calendar-task-indicator"
                                        aria-hidden="true"
                                    >
                                        {dayTasks.length > 3
                                            ? "3+"
                                            : "•".repeat(dayTasks.length)}
                                    </span>
                                )}
                            </button>
                        );
                    })}
                </div>

                <div className="calendar-legend">
                    <span>
                        <span className="calendar-legend-dot calendar-legend-dot--today"/>
                        Today
                    </span>
                    <span>
                        <span className="calendar-legend-dot calendar-legend-dot--tasks"/>
                        Has tasks
                    </span>
                </div>
            </div>

            <div className="calendar-day-panel">
                <div className="calendar-day-header">
                    <div>
                        <p className="eyebrow">YOUR SCHEDULE</p>
                        <h3>{formatSelectedDate(selectedDate)}</h3>
                        <p className="muted">
                            {selectedTasks.length === 1
                                ? "1 task scheduled"
                                : `${selectedTasks.length} tasks scheduled`}
                        </p>
                    </div>

                    <button
                        type='button'
                        className='primary-button calendar-add-button'
                        onClick={() => onCreateTask(selectedDate)}
                    >
                        <Plus size={15}/>
                        New Task    
                    </button>
                </div>

                {selectedTasks.length === 0 ? (
                    <div className="calendar-empty-state">
                        <p>No tasks Scheduled for this day.</p>
                        <span>Create a task to start planning your day.</span>
                    </div>
                ) : (
                    <ul className="calendar-task-list">
                        {selectedTasks.map((task) => (
                            <li className="calendar-task-item" key={task.id}>
                                <span
                                    className={`calendar-task-status calendar-task-status--${task.status
                                        .toLowerCase()
                                        .replace(" ", "-")}`}
                                    aria-hidden="true"
                                />

                                <button
                                    type="button"
                                    className="calendar-task-details calendar-task-details-button"
                                    onClick={() => onSelectTask(task.id)}
                                    aria-label={`View details for ${task.title}`}
                                >
                                    <strong>{task.title}</strong>
                                    <span>{task.status}</span>
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </section>
    );
}