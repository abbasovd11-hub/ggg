import { useState, type FormEvent } from 'react'
import {
  ALL_CATEGORIES,
  EXPENSE_CATEGORIES,
  FAMILY_MEMBERS,
  INCOME_CATEGORIES,
} from './constants'
import {
  calculateCategoryLimitStatuses,
  calculateExpenseCategoryTotals,
  calculateMonthTotals,
} from './calculations'
import {
  loadCategoryLimits,
  loadOperations,
  saveCategoryLimits,
  saveOperations,
} from './storage'
import { DatePicker } from './DatePicker'
import type {
  Category,
  CategoryLimits,
  FamilyMember,
  Operation,
  OperationDate,
  OperationType,
} from './types'
import './App.css'

function App() {
  const [operations, setOperations] = useState<Operation[]>(loadOperations)
  const [categoryLimits, setCategoryLimits] =
    useState<CategoryLimits>(loadCategoryLimits)
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonth())
  const [type, setType] = useState<OperationType>('expense')
  const [amount, setAmount] = useState('')
  const [category, setCategory] = useState<Category>('Продукты')
  const [date, setDate] = useState(getToday())
  const [member, setMember] = useState<FamilyMember>('Папа')
  const [comment, setComment] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [successMessage, setSuccessMessage] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [selectedMember, setSelectedMember] = useState<FamilyMember | ''>('')
  const [selectedCategory, setSelectedCategory] = useState<Category | ''>('')
  const [commentSearch, setCommentSearch] = useState('')

  const categories =
    type === 'expense' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES
  const monthOperations = operations
    .filter((operation) => operation.date.startsWith(selectedMonth))
    .sort((first, second) => {
      const dateComparison = second.date.localeCompare(first.date)
      return dateComparison !== 0
        ? dateComparison
        : second.id.localeCompare(first.id)
    })
  const totals = calculateMonthTotals(monthOperations)
  const categoryTotals = calculateExpenseCategoryTotals(monthOperations)
  const categoryLimitStatuses = calculateCategoryLimitStatuses(
    monthOperations,
    categoryLimits,
  )
  const filteredOperations = monthOperations.filter(
    (operation) =>
      (selectedMember === '' || operation.member === selectedMember) &&
      (selectedCategory === '' || operation.category === selectedCategory) &&
      (commentSearch.trim() === '' ||
        operation.comment
          ?.toLocaleLowerCase('ru-RU')
          .includes(commentSearch.trim().toLocaleLowerCase('ru-RU'))),
  )

  function handleTypeChange(nextType: OperationType) {
    setType(nextType)
    setCategory(
      nextType === 'expense' ? EXPENSE_CATEGORIES[0] : INCOME_CATEGORIES[0],
    )
  }

  function handleCategoryLimitChange(
    limitCategory: (typeof EXPENSE_CATEGORIES)[number],
    value: string,
  ) {
    const digits = value.replace(/\D/g, '')
    const nextLimits = { ...categoryLimits }

    if (digits === '') {
      delete nextLimits[limitCategory]
    } else {
      const limit = Number(digits)
      if (!Number.isSafeInteger(limit)) {
        return
      }
      nextLimits[limitCategory] = limit
    }

    saveCategoryLimits(nextLimits)
    setCategoryLimits(nextLimits)
  }

  function resetForm() {
    setEditingId(null)
    setType('expense')
    setAmount('')
    setCategory('Продукты')
    setDate(getToday())
    setMember('Папа')
    setComment('')
    setErrors({})
  }

  function startEditing(operation: Operation) {
    setEditingId(operation.id)
    setType(operation.type)
    setAmount(String(operation.amount))
    setCategory(operation.category)
    setDate(operation.date)
    setMember(operation.member)
    setComment(operation.comment ?? '')
    setErrors({})
    setSuccessMessage('')
  }

  function cancelEditing() {
    resetForm()
    setSuccessMessage('')
  }

  function exportOperations() {
    const header = ['Тип', 'Сумма', 'Категория', 'Дата', 'Участник', 'Комментарий']
    const rows = filteredOperations.map((operation) => [
      operation.type === 'income' ? 'Доход' : 'Расход',
      String(operation.amount),
      operation.category,
      operation.date,
      operation.member,
      operation.comment ?? '',
    ])
    const csv = [header, ...rows]
      .map((row) =>
        row
          .map((value) => {
            const safeValue = /^[\s]*[=+\-@]/.test(value)
              ? `'${value}`
              : value
            return `"${safeValue.replace(/"/g, '""')}"`
          })
          .join(';'),
      )
      .join('\r\n')
    const blob = new Blob([`\uFEFF${csv}`], {
      type: 'text/csv;charset=utf-8',
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `operatsii-${selectedMonth}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  function deleteOperation(operationId: string) {
    if (!window.confirm('Удалить эту операцию?')) {
      return
    }

    const nextOperations = operations.filter(
      (operation) => operation.id !== operationId,
    )
    saveOperations(nextOperations)
    setOperations(nextOperations)

    if (editingId === operationId) {
      resetForm()
    }

    setSuccessMessage('Операция удалена')
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const nextErrors: Record<string, string> = {}
    const parsedAmount = Number(amount)

    if (
      amount.trim() === '' ||
      !/^\d+$/.test(amount) ||
      !Number.isInteger(parsedAmount) ||
      parsedAmount <= 0
    ) {
      nextErrors.amount =
        'Введите целое число больше 0'
    }

    if (!isValidDate(date)) {
      nextErrors.date = 'Введите корректную дату'
    } else if (date > getToday()) {
      nextErrors.date = 'Дата не может быть в будущем'
    }

    setErrors(nextErrors)
    setSuccessMessage('')

    if (Object.keys(nextErrors).length > 0) {
      return
    }

    const operation: Operation = {
      id: editingId ?? crypto.randomUUID(),
      type,
      amount: parsedAmount,
      category,
      date: date as OperationDate,
      member,
      comment: comment.trim() || undefined,
    }

    const nextOperations = editingId
      ? operations.map((item) => (item.id === editingId ? operation : item))
      : [operation, ...operations]
    saveOperations(nextOperations)
    setOperations(nextOperations)
    setSelectedMonth(operation.date.slice(0, 7))

    setEditingId(null)
    setAmount('')
    setComment('')
    setErrors({})
    setSuccessMessage(
      editingId ? 'Операция обновлена' : 'Операция добавлена',
    )
  }

  return (
    <main className="budget-app">
      <h1>Семейный бюджет</h1>

      <div className="dashboard-layout">
        <div className="dashboard-sidebar">
          <form className="operation-form" onSubmit={handleSubmit} noValidate>
            {editingId && (
              <p className="editing-banner" role="status">
                Редактирование операции
              </p>
            )}
            <fieldset className="type-selector">
              <legend>Тип операции</legend>
              <label>
                <input
                  type="radio"
                  name="operation-type"
                  value="expense"
                  checked={type === 'expense'}
                  onChange={() => handleTypeChange('expense')}
                />
                Расход
              </label>
              <label>
                <input
                  type="radio"
                  name="operation-type"
                  value="income"
                  checked={type === 'income'}
                  onChange={() => handleTypeChange('income')}
                />
                Доход
              </label>
            </fieldset>

            <label>
              Сумма, ₸
              <input
                type="text"
                inputMode="numeric"
                value={amount}
                onChange={(event) =>
                  setAmount(event.target.value.replace(/\D/g, ''))
                }
                aria-invalid={Boolean(errors.amount)}
              />
              {errors.amount && (
                <span className="error">{errors.amount}</span>
              )}
            </label>

            <label>
              Категория
              <select
                value={category}
                onChange={(event) =>
                  setCategory(event.target.value as Category)
                }
              >
                {categories.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Дата
              <DatePicker
                value={date}
                onChange={setDate}
                error={errors.date}
              />
              {errors.date && <span className="error">{errors.date}</span>}
            </label>

            <label>
              Участник
              <select
                value={member}
                onChange={(event) =>
                  setMember(event.target.value as FamilyMember)
                }
              >
                {FAMILY_MEMBERS.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Комментарий
              <textarea
                rows={3}
                value={comment}
                onChange={(event) => setComment(event.target.value)}
              />
            </label>

            {successMessage && (
              <p className="success" role="status">
                {successMessage}
              </p>
            )}

            <div className="form-actions">
              <button type="submit">
                {editingId ? 'Сохранить изменения' : 'Добавить операцию'}
              </button>
              {editingId && (
                <button
                  type="button"
                  className="cancel-edit"
                  onClick={cancelEditing}
                >
                  Отмена
                </button>
              )}
            </div>
          </form>

          <section className="category-limits" aria-label="Лимиты расходов">
            <h2>Месячные лимиты</h2>
            <p className="limits-description">
              Лимиты одинаковы для всех месяцев. Предупреждения не блокируют
              добавление операций.
            </p>
            <ul>
              {EXPENSE_CATEGORIES.map((limitCategory) => {
                const status = categoryLimitStatuses.find(
                  (item) => item.category === limitCategory,
                )

                return (
                  <li key={limitCategory}>
                    <label>
                      <span>{limitCategory}</span>
                      <span className="limit-input-wrap">
                        <input
                          type="text"
                          inputMode="numeric"
                          value={categoryLimits[limitCategory] ?? ''}
                          placeholder="Не задан"
                          aria-label={`Месячный лимит: ${limitCategory}`}
                          onChange={(event) =>
                            handleCategoryLimitChange(
                              limitCategory,
                              event.currentTarget.value,
                            )
                          }
                        />
                        <span>₸</span>
                      </span>
                    </label>
                    {status && status.level !== 'normal' && (
                      <p
                        className={`limit-warning ${status.level}`}
                        role="status"
                      >
                        {status.level === 'exceeded'
                          ? 'Лимит достигнут или превышен'
                          : 'Использовано 80% лимита или больше'}
                        : {status.spent.toLocaleString('ru-RU')} из{' '}
                        {status.limit.toLocaleString('ru-RU')} ₸
                      </p>
                    )}
                  </li>
                )
              })}
            </ul>
          </section>
        </div>

        <div className="dashboard-content">
          <section className="month-navigation" aria-label="Выбор месяца">
            <button
              type="button"
              aria-label="Предыдущий месяц"
              onClick={() => setSelectedMonth(moveMonth(selectedMonth, -1))}
            >
              ←
            </button>
            <h2>{formatMonth(selectedMonth)}</h2>
            <button
              type="button"
              aria-label="Следующий месяц"
              onClick={() => setSelectedMonth(moveMonth(selectedMonth, 1))}
            >
              →
            </button>
          </section>

          <section className="month-totals" aria-label="Итоги месяца">
            <div>
              <span>Доходы</span>
              <strong>{totals.income.toLocaleString('ru-RU')} ₸</strong>
            </div>
            <div>
              <span>Расходы</span>
              <strong>{totals.expenses.toLocaleString('ru-RU')} ₸</strong>
            </div>
            <div>
              <span>Остаток</span>
              <strong>{totals.balance.toLocaleString('ru-RU')} ₸</strong>
            </div>
          </section>

          <section
            className="category-totals"
            aria-label="Расходы по категориям"
          >
            <h2>Расходы по категориям</h2>
            {categoryTotals.length === 0 ? (
              <p>Расходов нет</p>
            ) : (
              <ul>
                {categoryTotals.map((item) => (
                  <li key={item.category}>
                    <span>{item.category}</span>
                    <span>{item.amount.toLocaleString('ru-RU')} ₸</span>
                    <strong>{item.percentage}%</strong>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="operation-filters" aria-label="Фильтры операций">
            <label>
              Член семьи
              <select
                value={selectedMember}
                onChange={(event) => {
                  const value = event.currentTarget.value
                  setSelectedMember(
                    FAMILY_MEMBERS.find((item) => item === value) ?? '',
                  )
                }}
              >
                <option value="">Все члены семьи</option>
                {FAMILY_MEMBERS.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Категория
              <select
                value={selectedCategory}
                onChange={(event) => {
                  const value = event.currentTarget.value
                  setSelectedCategory(
                    ALL_CATEGORIES.find((item) => item === value) ?? '',
                  )
                }}
              >
                <option value="">Все категории</option>
                {ALL_CATEGORIES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Поиск по комментарию
              <input
                type="search"
                value={commentSearch}
                placeholder="Введите текст"
                onChange={(event) => setCommentSearch(event.currentTarget.value)}
              />
            </label>
            <button
              type="button"
              className="export-button"
              onClick={exportOperations}
              disabled={filteredOperations.length === 0}
            >
              Экспортировать в CSV
            </button>
          </section>

          <section className="operations-section">
            {monthOperations.length === 0 ? (
              <p className="empty-state">Операций нет</p>
            ) : filteredOperations.length === 0 ? (
              <p className="empty-state">
                Нет операций по выбранным фильтрам
              </p>
            ) : (
              <ul className="operations-list">
                {filteredOperations.map((operation) => (
                  <li key={operation.id} className="operation-item">
                    <div>
                      <strong>{operation.category}</strong>
                      <span>{operation.member}</span>
                      {operation.comment && <span>{operation.comment}</span>}
                    </div>
                    <div className="operation-value">
                      <strong
                        className={
                          operation.type === 'income' ? 'income' : 'expense'
                        }
                      >
                        {operation.type === 'income' ? '+' : '-'}
                        {operation.amount.toLocaleString('ru-RU')} ₸
                      </strong>
                      <time dateTime={operation.date}>{operation.date}</time>
                    </div>
                    <div className="operation-actions">
                      <button
                        type="button"
                        onClick={() => startEditing(operation)}
                      >
                        Изменить
                      </button>
                      <button
                        type="button"
                        className="delete-action"
                        onClick={() => deleteOperation(operation.id)}
                      >
                        Удалить
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </main>
  )
}

function getToday(): string {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function getCurrentMonth(): string {
  return getToday().slice(0, 7)
}

function moveMonth(month: string, offset: number): string {
  const [year, monthNumber] = month.split('-').map(Number)
  const date = new Date(year, monthNumber - 1 + offset, 1)
  const nextMonth = String(date.getMonth() + 1).padStart(2, '0')
  return `${date.getFullYear()}-${nextMonth}`
}

function formatMonth(month: string): string {
  const [year, monthNumber] = month.split('-').map(Number)
  return new Intl.DateTimeFormat('ru-RU', {
    month: 'long',
    year: 'numeric',
  }).format(new Date(year, monthNumber - 1, 1))
}

function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false
  }

  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(year, month - 1, day)

  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  )
}

export default App
