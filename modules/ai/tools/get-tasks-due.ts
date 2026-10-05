import { getTasks, getTaskCounts } from '@/modules/tasks/queries'
import { AIToolDefinition, AIToolResult } from '../types'
import { getTasksDueSchema, GetTasksDueInput } from './schemas'

export const getTasksDueTool: AIToolDefinition<GetTasksDueInput> = {
  name: 'getTasksDue',
  description:
    'Retrieve operational business tasks, follow-up calendar items, and action reminders. Supports filtering by view (TODAY, OVERDUE, UPCOMING, ALL), taskType, or priority.',
  parameters: getTasksDueSchema,
  requiredRole: 'DATA_ENTRY', // Operational - both ADMIN and DATA_ENTRY can view tasks
  execute: async (
    input: GetTasksDueInput
  ): Promise<AIToolResult> => {
    try {
      const [tasks, counts] = await Promise.all([
        getTasks({
          view: input.view,
          type: input.taskType,
          priority: input.priority,
          limit: 20,
        }),
        getTaskCounts(),
      ])

      return {
        success: true,
        data: {
          summary: {
            todayCount: counts.today,
            overdueCount: counts.overdue,
            upcomingCount: counts.upcoming,
            inProgressCount: counts.inProgress,
            doneCount: counts.done,
            totalPending: counts.today + counts.overdue + counts.upcoming + counts.inProgress,
          },
          selectedView: input.view,
          tasksCount: tasks.length,
          tasks: tasks.map((t) => ({
            id: t.id,
            title: t.title,
            description: t.description,
            taskType: t.taskType,
            dueDate: t.dueDate.toISOString().split('T')[0],
            isOverdue: t.isOverdue,
            isToday: t.isToday,
            priority: t.priority,
            status: t.status,
            relatedContact: t.relatedContact ? t.relatedContact.name : null,
            relatedPurchase: t.relatedPurchase ? t.relatedPurchase.purchaseNumber : null,
            relatedSale: t.relatedSale ? t.relatedSale.saleNumber : null,
            relatedExpense: t.relatedExpense ? t.relatedExpense.description : null,
          })),
        },
        source: {
          type: 'TASK',
          label: 'View Tasks',
          route: '/tasks',
        },
      }
    } catch (error) {
      console.error('[getTasksDueTool] Error:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to retrieve tasks.',
      }
    }
  },
}
