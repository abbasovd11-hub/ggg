import { EXPENSE_CATEGORIES } from './constants'
import type {
  CategoryLimits,
  ExpenseCategory,
  Operation,
} from './types'

export interface MonthTotals {
  income: number
  expenses: number
  balance: number
}

export interface ExpenseCategoryTotal {
  category: ExpenseCategory
  amount: number
  percentage: number
}

export interface CategoryLimitStatus {
  category: ExpenseCategory
  spent: number
  limit: number
  percentage: number
  level: 'normal' | 'warning' | 'exceeded'
}

export function calculateMonthTotals(
  operations: readonly Operation[],
): MonthTotals {
  let income = 0
  let expenses = 0

  for (const operation of operations) {
    if (operation.type === 'income') {
      income += operation.amount
    } else {
      expenses += operation.amount
    }
  }

  return {
    income,
    expenses,
    balance: income - expenses,
  }
}

export function calculateExpenseCategoryTotals(
  operations: readonly Operation[],
): ExpenseCategoryTotal[] {
  const amounts = EXPENSE_CATEGORIES.map((category) => ({
    category,
    amount: operations.reduce(
      (total, operation) =>
        operation.type === 'expense' && operation.category === category
          ? total + operation.amount
          : total,
      0,
    ),
  })).filter((item) => item.amount > 0)

  const expenseTotal = amounts.reduce((total, item) => total + item.amount, 0)
  if (expenseTotal === 0) {
    return []
  }

  const shares = amounts.map((item, index) => {
    const exactPercentage = (item.amount * 100) / expenseTotal
    const percentage = Math.floor(exactPercentage)

    return {
      ...item,
      percentage,
      remainder: exactPercentage - percentage,
      index,
    }
  })

  const remainingPercentage =
    100 - shares.reduce((total, item) => total + item.percentage, 0)
  const remainderOrder = [...shares].sort(
    (first, second) =>
      second.remainder - first.remainder || first.index - second.index,
  )

  for (let index = 0; index < remainingPercentage; index += 1) {
    remainderOrder[index].percentage += 1
  }

  return shares.map(({ category, amount, percentage }) => ({
    category,
    amount,
    percentage,
  }))
}

export function calculateCategoryLimitStatuses(
  operations: readonly Operation[],
  limits: CategoryLimits,
): CategoryLimitStatus[] {
  return EXPENSE_CATEGORIES.flatMap((category) => {
    const limit = limits[category]
    if (limit === undefined) {
      return []
    }

    const spent = operations.reduce(
      (total, operation) =>
        operation.type === 'expense' && operation.category === category
          ? total + operation.amount
          : total,
      0,
    )
    const percentage =
      limit === 0 ? (spent > 0 ? Infinity : 0) : (spent / limit) * 100

    return [
      {
        category,
        spent,
        limit,
        percentage,
        level:
          percentage >= 100
            ? 'exceeded'
            : percentage >= 80
              ? 'warning'
              : 'normal',
      },
    ]
  })
}
