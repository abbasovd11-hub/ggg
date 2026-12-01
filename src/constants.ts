import type {
  Category,
  ExpenseCategory,
  FamilyMember,
  IncomeCategory,
  OperationType,
} from './types'

export const EXPENSE_CATEGORIES: readonly ExpenseCategory[] = [
  'Продукты',
  'Транспорт',
  'Коммуналка',
  'Кафе',
  'Одежда',
  'Здоровье',
  'Развлечения',
  'Другое',
]

export const INCOME_CATEGORIES: readonly IncomeCategory[] = [
  'Зарплата',
  'Подработка',
  'Другое',
]

export const ALL_CATEGORIES: readonly Category[] = [
  ...EXPENSE_CATEGORIES,
  ...INCOME_CATEGORIES.filter((category) => category !== 'Другое'),
]

export const FAMILY_MEMBERS: readonly FamilyMember[] = [
  'Папа',
  'Мама',
  'Сын',
  'Дочь',
]

export const OPERATION_TYPES: readonly OperationType[] = [
  'expense',
  'income',
]
