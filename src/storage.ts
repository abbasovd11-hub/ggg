import { EXPENSE_CATEGORIES, FAMILY_MEMBERS, INCOME_CATEGORIES } from './constants'
import type {
  CategoryLimits,
  ExpenseCategory,
  FamilyMember,
  Operation,
  OperationDate,
  OperationType,
} from './types'

const OPERATIONS_KEY = 'family-budget.operations'
const CATEGORY_LIMITS_KEY = 'family-budget.category-limits'

function isOperationType(value: unknown): value is OperationType {
  return value === 'expense' || value === 'income'
}

function isFamilyMember(value: unknown): value is FamilyMember {
  return (
    typeof value === 'string' &&
    FAMILY_MEMBERS.some((member) => member === value)
  )
}

function isExpenseCategory(value: unknown): value is ExpenseCategory {
  return (
    typeof value === 'string' &&
    EXPENSE_CATEGORIES.some((category) => category === value)
  )
}

function isOperationDate(value: unknown): value is OperationDate {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
}

function isOperation(value: unknown): value is Operation {
  if (typeof value !== 'object' || value === null) {
    return false
  }

  const operation = value as Record<string, unknown>
  const categoryIsValid =
    typeof operation.category === 'string' &&
    (EXPENSE_CATEGORIES.some((category) => category === operation.category) ||
      INCOME_CATEGORIES.some((category) => category === operation.category))

  return (
    typeof operation.id === 'string' &&
    isOperationType(operation.type) &&
    typeof operation.amount === 'number' &&
    Number.isInteger(operation.amount) &&
    operation.amount > 0 &&
    categoryIsValid &&
    isOperationDate(operation.date) &&
    isFamilyMember(operation.member) &&
    (operation.comment === undefined || typeof operation.comment === 'string')
  )
}

function readJson(key: string): unknown {
  const savedValue = localStorage.getItem(key)
  if (savedValue === null) {
    return null
  }

  try {
    return JSON.parse(savedValue) as unknown
  } catch {
    return null
  }
}

export function loadOperations(): Operation[] {
  const savedOperations = readJson(OPERATIONS_KEY)
  if (!Array.isArray(savedOperations)) {
    return []
  }

  return savedOperations.filter(isOperation)
}

export function saveOperations(operations: readonly Operation[]): void {
  localStorage.setItem(OPERATIONS_KEY, JSON.stringify(operations))
}

export function loadCategoryLimits(): CategoryLimits {
  const savedLimits = readJson(CATEGORY_LIMITS_KEY)
  if (typeof savedLimits !== 'object' || savedLimits === null) {
    return {}
  }

  const limits: CategoryLimits = {}
  const entries = Object.entries(savedLimits)

  for (const [category, limit] of entries) {
    if (
      isExpenseCategory(category) &&
      typeof limit === 'number' &&
      Number.isInteger(limit) &&
      limit >= 0
    ) {
      limits[category] = limit
    }
  }

  return limits
}

export function saveCategoryLimits(limits: CategoryLimits): void {
  localStorage.setItem(CATEGORY_LIMITS_KEY, JSON.stringify(limits))
}
