import { db } from '@/lib/db'

export async function getPendingTasks(limit = 5) {
  const now = new Date()

  const tasks = await db.task.findMany({
    where: {
      status: 'PENDING',
    },
    include: {
      relatedContact: { select: { id: true, name: true, phone: true } },
      relatedPurchase: { select: { id: true, purchaseNumber: true } },
    },
    orderBy: { dueDate: 'asc' },
    take: limit,
  })

  return tasks.map((t) => ({
    ...t,
    isOverdue: t.dueDate < now,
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
