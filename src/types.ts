export type OperationType = 'expense' | 'income'

export type ExpenseCategory =
  | 'Продукты'
  | 'Транспорт'
  | 'Коммуналка'
  | 'Кафе'
  | 'Одежда'
  | 'Здоровье'
  | 'Развлечения'
  | 'Другое'

export type IncomeCategory = 'Зарплата' | 'Подработка' | 'Другое'

export type Category = ExpenseCategory | IncomeCategory

export type FamilyMember = 'Папа' | 'Мама' | 'Сын' | 'Дочь'

export type OperationDate = `${string}-${string}-${string}`

export interface Operation {
  id: string
  type: OperationType
  amount: number
  category: Category
  date: OperationDate
  member: FamilyMember
  comment?: string
}

export type CategoryLimits = Partial<Record<ExpenseCategory, number>>
