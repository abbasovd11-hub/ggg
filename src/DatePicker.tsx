import { useEffect, useRef, useState } from 'react'

interface DatePickerProps {
  value: string
  onChange: (value: string) => void
  error?: string
}

const WEEK_DAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']

const MONTHS = [
  'Январь',
  'Февраль',
  'Март',
  'Апрель',
  'Май',
  'Июнь',
  'Июль',
  'Август',
  'Сентябрь',
  'Октябрь',
  'Ноябрь',
  'Декабрь',
]

function formatDateToString(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function parseDate(value: string): Date {
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year, month - 1, day)
}

function formatDisplayDate(value: string): string {
  const date = parseDate(value)
  return new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date)
}

export function DatePicker({ value, onChange, error }: DatePickerProps) {
  const [isOpen, setIsOpen] = useState(false)
  const selectedDate = parseDate(value)
  const [viewYear, setViewYear] = useState(selectedDate.getFullYear())
  const [viewMonth, setViewMonth] = useState(selectedDate.getMonth())
  const containerRef = useRef<HTMLDivElement>(null)
  const today = formatDateToString(new Date())
  const todayDate = parseDate(today)

  useEffect(() => {
    function handlePointerDown(event: PointerEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false)
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsOpen(false)
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [])

  function openCalendar() {
    const date = parseDate(value)
    setViewYear(date.getFullYear())
    setViewMonth(date.getMonth())
    setIsOpen((current) => !current)
  }

  function moveMonth(offset: number) {
    const nextDate = new Date(viewYear, viewMonth + offset, 1)
    setViewYear(nextDate.getFullYear())
    setViewMonth(nextDate.getMonth())
  }

  const firstDay = new Date(viewYear, viewMonth, 1)
  const leadingEmptyDays = (firstDay.getDay() + 6) % 7
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate()
  const isCurrentOrFutureMonth =
    viewYear > todayDate.getFullYear() ||
    (viewYear === todayDate.getFullYear() &&
      viewMonth >= todayDate.getMonth())

  return (
    <div className="date-picker" ref={containerRef}>
      <button
        type="button"
        className="date-picker-trigger"
        onClick={openCalendar}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        aria-invalid={Boolean(error)}
      >
        <span>{formatDisplayDate(value)}</span>
        <span aria-hidden="true">▾</span>
      </button>

      {isOpen && (
        <div
          className="date-picker-calendar"
          role="dialog"
          aria-label="Выбор даты"
        >
          <div className="date-picker-header">
            <button
              type="button"
              aria-label="Предыдущий месяц"
              onClick={() => moveMonth(-1)}
            >
              ←
            </button>
            <strong>
              {MONTHS[viewMonth]} {viewYear}
            </strong>
            <button
              type="button"
              aria-label="Следующий месяц"
              onClick={() => moveMonth(1)}
              disabled={isCurrentOrFutureMonth}
            >
              →
            </button>
          </div>

          <div className="date-picker-weekdays" aria-hidden="true">
            {WEEK_DAYS.map((weekDay) => (
              <span key={weekDay}>{weekDay}</span>
            ))}
          </div>

          <div className="date-picker-days">
            {Array.from({ length: leadingEmptyDays }, (_, index) => (
              <span key={`empty-${index}`} />
            ))}
            {Array.from({ length: daysInMonth }, (_, index) => {
              const day = index + 1
              const date = new Date(viewYear, viewMonth, day)
              const dateString = formatDateToString(date)
              const isFuture = dateString > today
              const isSelected = dateString === value
              const isToday = dateString === today

              return (
                <button
                  type="button"
                  key={dateString}
                  className={[
                    isSelected ? 'selected' : '',
                    isToday ? 'today' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  disabled={isFuture}
                  onClick={() => {
                    onChange(dateString)
                    setIsOpen(false)
                  }}
                  aria-label={formatDisplayDate(dateString)}
                  aria-current={isToday ? 'date' : undefined}
                >
                  {day}
                </button>
              )
            })}
          </div>

          <button
            type="button"
            className="date-picker-today"
            onClick={() => {
              onChange(today)
              setViewYear(todayDate.getFullYear())
              setViewMonth(todayDate.getMonth())
              setIsOpen(false)
            }}
          >
            Сегодня
          </button>
        </div>
      )}
    </div>
  )
}
