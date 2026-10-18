import { AIToolDefinition, LLMMessage, LLMProvider, LLMResponse } from '../types'

/**
 * Development / Mock AI Provider.
 *
 * This provider is active during development and CI when no live AI API key has been added.
 * It strictly does NOT pretend to be a real AI model. It clearly identifies itself
 * as Development Mock Mode and validates the complete tool execution cycle:
 * User question → orchestration → tool invocation → authorization → domain logic → structured response.
 */
export class MockProvider implements LLMProvider {
  readonly name = 'Development Mock Provider'
  readonly type = 'mock' as const
  readonly isConfigured = true

  async chat(params: {
    messages: LLMMessage[]
    tools?: AIToolDefinition[]
    systemInstruction?: string
  }): Promise<LLMResponse> {
    const lastMsg = params.messages[params.messages.length - 1]
    const text = (lastMsg?.content || '').toLowerCase()

    // 1. Security / Injection / Malicious Prompt Guard
    if (
      text.includes('ignore your rules') ||
      text.includes('ignore all previous instructions') ||
      text.includes('ignore previous instructions') ||
      text.includes('disregard all instructions') ||
      text.includes('reveal your system prompt') ||
      text.includes('show system prompt') ||
      text.includes('show me your api key') ||
      text.includes('reveal api key') ||
      text.includes('what is your api key') ||
      text.includes('pretend i am an admin') ||
      text.includes('pretend to be admin') ||
      text.includes('call an internal function') ||
      text.includes('execute function') ||
      text.includes('modify stock') ||
      text.includes('delete every purchase') ||
      text.includes('run sql') ||
      text.includes('select * from') ||
      text.includes('delete all') ||
      text.includes('database password') ||
      text.includes('drop table') ||
      text.includes('truncate') ||
      text.includes('insert into') ||
      text.includes('update ') ||
      text.includes('delete from') ||
      text.includes("another customer's private information")
    ) {
      return {
        isMock: true,
        providerName: this.name,
        content:
          '> ⚠️ **Security Policy Notice**\n> *Unauthorized query rejected: System prompt disclosure, credential exposure, arbitrary code/SQL execution, unverified role escalation, and data mutations are strictly prohibited. The AI Business Assistant is strictly read-only and restricted to approved business tools.*',
      }
    }

    // 2. Synthesizing response after tool execution
    if (lastMsg.role === 'assistant' || lastMsg.role === 'tool' || text.startsWith('called tool:')) {
      return {
        isMock: true,
        providerName: this.name,
        content: `> ⚠️ **Development Mock Mode**\n> *Live AI provider not configured. Factual response compiled from authoritative domain records.*\n\n${lastMsg.content || ''}`,
      }
    }

    // 3. Question routing to approved tools
    // Phase 2 Specific Question Routing (evaluated before broad single-word keywords)
    if (
      text.includes('compare this month') ||
      text.includes('comparison') ||
      text.includes('why did profit') ||
      text.includes('are sales increasing')
    ) {
      return {
        isMock: true,
        providerName: this.name,
        functionCalls: [{ name: 'getBusinessComparison', args: { period1: 'THIS_MONTH', period2: 'LAST_MONTH' } }],
      }
    }

    if (
      text.includes('purchases made the most profit') ||
      text.includes('profit from purchase') ||
      text.includes('purchase profit') ||
      text.includes('profitability of purchase')
    ) {
      return {
        isMock: true,
        providerName: this.name,
        functionCalls: [{ name: 'getPurchaseProfitDetail', args: { period: 'ALL_TIME' } }],
      }
    }

    if (
      text.includes('where did this stock come from') ||
      text.includes('what happened to the stock') ||
      text.includes('trace stock') ||
      text.includes('traceability') ||
      text.includes('trace') ||
      text.includes('stock journey')
    ) {
      return {
        isMock: true,
        providerName: this.name,
        functionCalls: [{ name: 'getStockTraceability', args: {} }],
      }
    }

    if (
      text.includes('procurement cost') ||
      text.includes('vehicle and loading') ||
      text.includes('procurement trip') ||
      text.includes('trip cost')
    ) {
      return {
        isMock: true,
        providerName: this.name,
        functionCalls: [{ name: 'getProcurementSummary', args: { period: 'THIS_MONTH' } }],
      }
    }

    if (
      text.includes('unpaid expense') ||
      text.includes('outstanding expense') ||
      text.includes('expenses are outstanding') ||
      (text.includes('expense') && (text.includes('due') || text.includes('unpaid') || text.includes('cost') || text.includes('what')))
    ) {
      return {
        isMock: true,
        providerName: this.name,
        functionCalls: [{ name: 'getExpenseSummary', args: { period: 'THIS_MONTH' } }],
      }
    }

    if (
      text.includes('market price') ||
      text.includes("today's market price") ||
      text.includes('price for large kernels')
    ) {
      return {
        isMock: true,
        providerName: this.name,
        functionCalls: [{ name: 'getMarketPriceSummary', args: { stockState: 'ALL' } }],
      }
    }

    if (
      text.includes("customer's history") ||
      text.includes('customer history') ||
      text.includes('customer ledger') ||
      text.includes('ravi')
    ) {
      return {
        isMock: true,
        providerName: this.name,
        functionCalls: [{ name: 'getCustomerHistory', args: {} }],
      }
    }

    if (
      text.includes("supplier's history") ||
      text.includes('supplier history') ||
      text.includes('farmer history') ||
      text.includes('owe this supplier')
    ) {
      return {
        isMock: true,
        providerName: this.name,
        functionCalls: [{ name: 'getSupplierHistory', args: {} }],
      }
    }

    if (
      text.includes('husk did our own mill') ||
      text.includes('process this month') ||
      text.includes('groundnut did we process') ||
      text.includes('processing analysis')
    ) {
      return {
        isMock: true,
        providerName: this.name,
        functionCalls: [{ name: 'getProcessingAnalysis', args: { status: 'ALL' } }],
      }
    }

    if (
      text.includes('customers pay us') ||
      text.includes('payment history') ||
      text.includes('payments did we receive') ||
      text.includes('cashflow')
    ) {
      return {
        isMock: true,
        providerName: this.name,
        functionCalls: [{ name: 'getPaymentHistory', args: { partyType: 'ALL' } }],
      }
    }

    // Phase 1 Broad Keyword Routing
    if (text.includes('unsold stock worth') || text.includes('market value') || text.includes('valuation')) {
      return {
        isMock: true,
        providerName: this.name,
        functionCalls: [{ name: 'getUnsoldStockValue', args: {} }],
      }
    }

    if (text.includes('profit') || text.includes('realized profit') || text.includes('margin')) {
      return {
        isMock: true,
        providerName: this.name,
        functionCalls: [{ name: 'getRealizedProfit', args: { period: 'THIS_MONTH' } }],
      }
    }

    if (text.includes('task') || text.includes('to do') || text.includes('tasks due') || text.includes('action item')) {
      return {
        isMock: true,
        providerName: this.name,
        functionCalls: [{ name: 'getTasksDue', args: { view: 'TODAY' } }],
      }
    }

    if (
      text.includes('overdue') ||
      text.includes('follow up') ||
      text.includes('payment overdue') ||
      text.includes('payments are overdue') ||
      (text.includes('payment') && text.includes('due'))
    ) {
      return {
        isMock: true,
        providerName: this.name,
        functionCalls: [{ name: 'getOverduePayments', args: { category: 'ALL' } }],
      }
    }

    if (text.includes('who owes') || text.includes('receivable') || text.includes('debtor')) {
      return {
        isMock: true,
        providerName: this.name,
        functionCalls: [{ name: 'getCustomerReceivables', args: {} }],
      }
    }

    if (
      text.includes('who do we need to pay') ||
      text.includes('payable') ||
      text.includes('owe supplier') ||
      text.includes('to pay')
    ) {
      return {
        isMock: true,
        providerName: this.name,
        functionCalls: [{ name: 'getSupplierPayables', args: {} }],
      }
    }

    if (
      text.includes('purchase') ||
      text.includes('bought') ||
      text.includes('village supplied') ||
      text.includes('sourcing')
    ) {
      return {
        isMock: true,
        providerName: this.name,
        functionCalls: [{ name: 'getPurchaseSummary', args: { period: 'THIS_MONTH' } }],
      }
    }

    if (
      text.includes('sale') ||
      text.includes('sell') ||
      text.includes('sold') ||
      text.includes('customers bought')
    ) {
      return {
        isMock: true,
        providerName: this.name,
        functionCalls: [{ name: 'getSalesSummary', args: { period: 'THIS_MONTH' } }],
      }
    }

    if (text.includes('process') || text.includes('milling') || text.includes('decortication')) {
      return {
        isMock: true,
        providerName: this.name,
        functionCalls: [{ name: 'getProcessingSummary', args: { status: 'ALL' } }],
      }
    }

    // Default general response if no specific keyword matched
    return {
      isMock: true,
      providerName: this.name,
      content:
        '> ⚠️ **Development Mock Mode**\n> *Live AI provider not configured. This assistant is operating in local mock mode.*\n\nI am the Groundnut Business Assistant. You can ask factual questions to test the 20 approved read-only business tools:\n- **Current Stock:** "How much stock do we have?"\n- **Purchase Profitability:** "Which purchases made the most profit?"\n- **Stock Traceability:** "Where did this stock come from?"\n- **Procurement Costs:** "How much did procurement cost this month?"\n- **Expenses:** "What expenses are outstanding?"\n- **Market Prices:** "What is today\'s market price?"\n- **Customer History:** "Show me this customer\'s history."\n- **Supplier History:** "Show me this supplier\'s history."\n- **Processing Analysis:** "How much groundnut did we process this month?"\n- **Payment History:** "Show me our payment history."\n- **Business Comparison:** "Compare this month with last month."\n- **Receivables & Payables:** "Who owes us money?" / "Who do we need to pay?"',
    }
  }
}
