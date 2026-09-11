import { db } from '@/lib/db'

export interface PendingTaskItem {
  id: string
  title: string
  description: string | null
  taskType: string
  dueDate: Date
  priority: string
  status: string
  notes: string | null
  isOverdue: boolean
  relatedContact: { id: string; name: string; phone: string | null } | null
  relatedPurchase: { id: string; purchaseNumber: string } | null
  relatedSale?: { id: string; saleNumber: string } | null
}

export async function getPendingTasks(limit = 5): Promise<PendingTaskItem[]> {
  const now = new Date()

  // Dynamic include prevents stale in-memory TSServer AST mismatches
  const includeQuery: Record<string, unknown> = {
    relatedContact: { select: { id: true, name: true, phone: true } },
    relatedPurchase: { select: { id: true, purchaseNumber: true } },
    relatedSale: { select: { id: true, saleNumber: true } },
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const tasks = await (db.task.findMany as any)({
    where: {
      status: 'PENDING',
    },
    include: includeQuery,
    orderBy: { dueDate: 'asc' },
    take: limit,
  })

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return tasks.map((t: any) => ({
    id: t.id,
    title: t.title,
    description: t.description,
    taskType: t.taskType,
    dueDate: t.dueDate,
    priority: t.priority,
    status: t.status,
    notes: t.notes,
    isOverdue: t.dueDate < now,
    relatedContact: t.relatedContact || null,
    relatedPurchase: t.relatedPurchase || null,
    relatedSale: t.relatedSale || null,
  }))
}

export async function getTaskCounts() {
  const now = new Date()

  const [pending, overdue, done] = await Promise.all([
    db.task.count({ where: { status: 'PENDING', dueDate: { gte: now } } }),
    db.task.count({ where: { status: 'PENDING', dueDate: { lt: now } } }),
    db.task.count({ where: { status: 'DONE' } }),
  ])

  return {
    pending,
    overdue,
    done,
    totalActive: pending + overdue,
  }
}
