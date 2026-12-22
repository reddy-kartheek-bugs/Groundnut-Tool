'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import ReactMarkdown from 'react-markdown'
import {
  Sparkles,
  Send,
  Bot,
  User,
  ExternalLink,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Loader2,
  X,
  ChevronDown,
  ChevronUp,
} from 'lucide-react'
import { useTranslation } from '@/lib/i18n/context'
import { sendAssistantMessageAction } from '@/modules/ai/actions'
import { ChatMessage, SourceReference } from '@/modules/ai/types'
import { cn } from '@/lib/utils'

interface FloatingAIAssistantProps {
  userRole?: 'ADMIN' | 'DATA_ENTRY'
  userName?: string
  userId?: string
  tenantId?: string
}

function generateClientMessageId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`
}

export default function FloatingAIAssistant({
  userRole = 'ADMIN',
  userName,
  userId = '',
  tenantId = '',
}: FloatingAIAssistantProps) {
  const pathname = usePathname()
  const { t } = useTranslation()
  const storageKey = `farmsaas_ai_assistant_history_${tenantId}_${userId}`

  const [isOpen, setIsOpen] = useState(false)
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        sessionStorage.removeItem('farmsaas_ai_assistant_history')
        const saved = sessionStorage.getItem(storageKey)
        if (saved) {
          const parsed = JSON.parse(saved)
          if (Array.isArray(parsed) && parsed.length > 0) {
            return parsed
          }
        }
      } catch {
        // Ignore sessionStorage issues
      }
    }
    return []
  })

  const [input, setInput] = useState('')
  const [isPending, setIsPending] = useState(false)
  const [pendingStatusText, setPendingStatusText] = useState('')
  const [lastUserQuery, setLastUserQuery] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [expandedTools, setExpandedTools] = useState<Record<string, boolean>>({})

  const messagesEndRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  // Sync to sessionStorage scoped by tenant and user
  useEffect(() => {
    try {
      if (messages.length > 0) {
        sessionStorage.setItem(storageKey, JSON.stringify(messages))
      } else {
        sessionStorage.removeItem(storageKey)
      }
    } catch {
      // Ignore
    }
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages, isPending, isOpen, storageKey])

  // Focus textarea when panel opens
  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => {
        textareaRef.current?.focus()
      }, 100)
      return () => clearTimeout(timer)
    }
  }, [isOpen])

  // Handle Escape key to close panel
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen])

  // Suggested Questions filtered by userRole
  const allStarterPrompts = [
    { label: t('assistant.starterStock'), query: t('assistant.starterStock'), statusKey: 'statusCheckingStock', adminOnly: false },
    { label: t('assistant.starterProcessing'), query: t('assistant.starterProcessing'), statusKey: 'statusCheckingProcessing', adminOnly: false },
    { label: t('assistant.starterTasks'), query: t('assistant.starterTasks'), statusKey: 'statusCheckingTasks', adminOnly: false },
    { label: t('assistant.starterReceivables'), query: t('assistant.starterReceivables'), statusKey: 'statusCheckingReceivables', adminOnly: true },
    { label: t('assistant.starterProfit'), query: t('assistant.starterProfit'), statusKey: 'statusAnalyzingProfit', adminOnly: true },
    { label: t('assistant.starterOverdue'), query: t('assistant.starterOverdue'), statusKey: 'statusCheckingReceivables', adminOnly: true },
    { label: t('assistant.starterPurchases'), query: t('assistant.starterPurchases'), statusKey: 'statusAnalyzingPurchases', adminOnly: false },
    { label: t('assistant.starterComparison'), query: t('assistant.starterComparison'), statusKey: 'statusComparingPeriods', adminOnly: true },
  ]
  const starterPrompts =
    userRole === 'ADMIN'
      ? allStarterPrompts.slice(0, 6)
      : allStarterPrompts.filter((p) => !p.adminOnly)

  // Dynamic execution status helper based on user question context
  const deriveToolStatus = (queryText: string): string => {
    const q = queryText.toLowerCase()
    if (q.includes('stock') || q.includes('inventory') || q.includes('godown') || q.includes('సరుకు') || q.includes('నిల్వ')) {
      return t('assistant.statusCheckingStock')
    }
    if (q.includes('owe') || q.includes('receivable') || q.includes('customer') || q.includes('డబ్బు ఇవ్వాలి')) {
      return t('assistant.statusCheckingReceivables')
    }
    if (q.includes('payable') || q.includes('supplier') || q.includes('farmer') || q.includes('చెల్లించాలి')) {
      return t('assistant.statusCheckingPayables')
    }
    if (q.includes('purchase') || q.includes('bought') || q.includes('కొనుగోలు')) {
      return t('assistant.statusAnalyzingPurchases')
    }
    if (q.includes('sale') || q.includes('sold') || q.includes('అమ్మకం')) {
      return t('assistant.statusAnalyzingSales')
    }
    if (q.includes('profit') || q.includes('margin') || q.includes('లాభం')) {
      return t('assistant.statusAnalyzingProfit')
    }
    if (q.includes('process') || q.includes('mill') || q.includes('husk') || q.includes('ప్రాసెసింగ్')) {
      return t('assistant.statusCheckingProcessing')
    }
    if (q.includes('expense') || q.includes('cost') || q.includes('rent') || q.includes('ఖర్చు')) {
      return t('assistant.statusCheckingExpenses')
    }
    if (q.includes('market') || q.includes('price') || q.includes('ధర')) {
      return t('assistant.statusCheckingMarketPrices')
    }
    if (q.includes('compare') || q.includes('comparison') || q.includes('పోల్చండి')) {
      return t('assistant.statusComparingPeriods')
    }
    if (q.includes('task') || q.includes('పనులు')) {
      return t('assistant.statusCheckingTasks')
    }
    if (q.includes('payment') || q.includes('cashflow') || q.includes('చెల్లింపు')) {
      return t('assistant.statusCheckingPayments')
    }
    return t('assistant.typing')
  }

  const handleSendMessage = useCallback(
    async (textToSend?: string) => {
      const query = (textToSend || input).trim()
      if (!query || isPending) return

      setErrorMessage(null)
      setInput('')
      setLastUserQuery(query)

      const status = deriveToolStatus(query)
      setPendingStatusText(status)

      const userMsg: ChatMessage = {
        id: generateClientMessageId('user'),
        role: 'user',
        content: query,
        createdAt: new Date().toISOString(),
      }

      const updatedHistory = [...messages, userMsg]
      setMessages(updatedHistory)
      setIsPending(true)

      try {
        const response = await sendAssistantMessageAction(updatedHistory, query)

        if (response.success && response.message) {
          setMessages((prev) => [...prev, response.message!])
        } else {
          setErrorMessage(response.error || t('assistant.failedToRespond'))
        }
      } catch (err) {
        console.error('[FloatingAIAssistant] Send error:', err)
        setErrorMessage(
          err instanceof Error ? err.message : t('assistant.failedToRespond')
        )
      } finally {
        setIsPending(false)
        setPendingStatusText('')
        textareaRef.current?.focus()
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [input, isPending, messages, t]
  )

  const handleRetry = () => {
    if (lastUserQuery) {
      handleSendMessage(lastUserQuery)
    }
  }

  const handleClearChat = () => {
    setMessages([])
    setErrorMessage(null)
    setLastUserQuery(null)
    try {
      sessionStorage.removeItem(storageKey)
    } catch {
      // Ignore
    }
    textareaRef.current?.focus()
  }

  const toggleTools = (messageId: string) => {
    setExpandedTools((prev) => ({
      ...prev,
      [messageId]: !prev[messageId],
    }))
  }

  // Handle textarea enter vs shift+enter
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  // Hide floating button when user is on the dedicated full-page /assistant view
  if (pathname === '/assistant') {
    return null
  }

  return (
    <>
      {/* Floating Action Button - Positioned on Bottom-Right */}
      <div
        className="fixed z-40 transition-all duration-300 ease-in-out bottom-6 right-6"
        style={{
          position: 'fixed',
          bottom: '1.5rem',
          right: '1.5rem',
          zIndex: 40,
        }}
      >
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          className={cn(
            'group relative flex items-center justify-center w-14 h-14 rounded-full transition-all duration-200 cursor-pointer shadow-lg hover:shadow-xl focus:outline-hidden focus:ring-3 focus:ring-[#C8943D]/60',
            isOpen
              ? 'bg-[#2F562C] text-white rotate-90 scale-100 ring-2 ring-[#C8943D]'
              : 'bg-[#3F6B3A] hover:bg-[#2F562C] text-white hover:scale-105 active:scale-95'
          )}
          aria-label={t('assistant.floatingButtonLabel')}
          title={t('assistant.floatingButtonLabel')}
          aria-expanded={isOpen}
          aria-haspopup="dialog"
        >
          {isOpen ? (
            <X className="w-6 h-6 transition-transform duration-200 -rotate-90" />
          ) : (
            <>
              <Sparkles className="w-6 h-6 text-white group-hover:rotate-12 transition-transform duration-200" />
              {/* Subtle gold badge accent */}
              <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#C8943D] opacity-40"></span>
                <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-[#C8943D] border-2 border-[#FFFDF7]"></span>
              </span>
            </>
          )}
        </button>
      </div>

      {/* Expandable Chat Panel - Anchored to Bottom-Right */}
      {isOpen && (
        <div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-label={t('assistant.title')}
          className={cn(
            'fixed z-50 flex flex-col bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl shadow-2xl overflow-hidden transition-all duration-300 ease-out',
            // Mobile: responsive bottom sheet
            'inset-x-2 bottom-20 top-16 sm:inset-auto sm:top-auto sm:bottom-22 sm:right-6',
            // Desktop dimensions: ~420px wide, ~600px tall, respecting viewport
            'sm:w-[420px] sm:h-[600px] sm:max-h-[calc(100vh-7.5rem)] sm:max-w-[calc(100vw-5rem)]'
          )}
          style={{
            position: 'fixed',
            zIndex: 50,
          }}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 bg-[#F7F4EA] border-b border-[#DDD8C9] select-none">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-[#3F6B3A] text-white flex items-center justify-center shadow-xs">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="text-xs font-bold text-[#283128] uppercase tracking-wider">
                    {t('assistant.title')}
                  </h3>
                  <span
                    className={cn(
                      'text-[9px] font-bold px-1.5 py-0.2 rounded border uppercase',
                      userRole === 'ADMIN'
                        ? 'bg-[#EBF2E8] text-[#3F6B3A] border-[#C6DCC3]'
                        : 'bg-[#FAF4E6] text-[#8A5A32] border-[#E8D5AC]'
                    )}
                  >
                    {userRole}
                  </span>
                </div>
                <p className="text-[11px] text-[#65705F]">
                  {t('assistant.chatPanelSubtitle')}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearChat}
                  className="p-1.5 rounded-lg text-[#65705F] hover:text-[#283128] hover:bg-[#DDD8C9]/40 transition-colors cursor-pointer"
                  title={t('assistant.clearConversation')}
                  aria-label={t('assistant.clearConversation')}
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              )}
              <Link
                href="/assistant"
                className="p-1.5 rounded-lg text-[#65705F] hover:text-[#3F6B3A] hover:bg-[#DDD8C9]/40 transition-colors hidden sm:inline-flex"
                title="Open full page"
                onClick={() => setIsOpen(false)}
              >
                <ExternalLink className="w-4 h-4" />
              </Link>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-lg text-[#65705F] hover:text-[#283128] hover:bg-[#DDD8C9]/40 transition-colors cursor-pointer"
                title={t('assistant.close')}
                aria-label={t('assistant.close')}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Conversation Area */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3.5 scroll-smooth text-xs">
            {messages.length === 0 ? (
              <div className="h-full flex flex-col justify-center items-center text-center p-3 select-none">
                <div className="w-10 h-10 rounded-2xl bg-[#C8943D]/15 text-[#C8943D] flex items-center justify-center mb-2.5">
                  <Bot className="w-5 h-5" />
                </div>
                <h4 className="text-sm font-bold text-[#283128] mb-1">
                  {userName ? `Hello, ${userName}` : t('assistant.emptyStateTitle')}
                </h4>
                <p className="text-xs text-[#65705F] max-w-xs mb-4">
                  {t('assistant.emptyStateSubtitle')}
                </p>

                {/* Suggested Questions Grid (Requirement 4) */}
                <div className="w-full grid grid-cols-1 gap-1.5 text-left">
                  {starterPrompts.map((p, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSendMessage(p.query)}
                      className="text-xs font-medium px-3 py-2 rounded-xl bg-white hover:bg-[#F7F4EA] text-[#283128] border border-[#DDD8C9] hover:border-[#3F6B3A] shadow-2xs transition-all text-left flex items-center justify-between group cursor-pointer"
                    >
                      <span className="truncate pr-2">{p.label}</span>
                      <Sparkles className="w-3 h-3 text-[#C8943D] opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m) => {
                const isUser = m.role === 'user'

                return (
                  <div
                    key={m.id}
                    className={cn('flex gap-2', isUser ? 'justify-end' : 'justify-start')}
                  >
                    {!isUser && (
                      <div className="w-6 h-6 rounded-full bg-[#3F6B3A]/10 text-[#3F6B3A] flex items-center justify-center shrink-0 mt-0.5">
                        <Bot className="w-3.5 h-3.5" />
                      </div>
                    )}

                    <div
                      className={cn(
                        'max-w-[88%] rounded-2xl px-3 py-2.5 shadow-2xs text-xs',
                        isUser
                          ? 'bg-[#3F6B3A] text-white rounded-br-xs'
                          : 'bg-[#FFFDF7] text-[#283128] border border-[#DDD8C9] rounded-bl-xs'
                      )}
                    >
                      {/* Tool Call Activity Pill (for Assistant messages) */}
                      {!isUser && m.toolCalls && m.toolCalls.length > 0 && (
                        <div className="mb-2 pb-1.5 border-b border-[#DDD8C9]/70">
                          <button
                            type="button"
                            onClick={() => toggleTools(m.id)}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#3F6B3A] bg-[#3F6B3A]/10 px-2 py-0.5 rounded-md hover:bg-[#3F6B3A]/20 transition-colors cursor-pointer"
                          >
                            <CheckCircle2 className="w-3 h-3 text-[#3F6B3A]" />
                            <span>
                              {m.toolCalls.length === 1
                                ? `Checked ${m.toolCalls[0].toolName}`
                                : `Executed ${m.toolCalls.length} tools`}
                            </span>
                            {expandedTools[m.id] ? (
                              <ChevronUp className="w-3 h-3" />
                            ) : (
                              <ChevronDown className="w-3 h-3" />
                            )}
                          </button>

                          {expandedTools[m.id] && (
                            <div className="mt-1.5 text-[10px] space-y-1 bg-[#F7F4EA] p-1.5 rounded-md text-[#283128]">
                              {m.toolCalls.map((tc, idx) => (
                                <div key={idx} className="font-mono">
                                  <span className="font-bold text-[#3F6B3A]">● {tc.toolName}</span>
                                  {tc.error && (
                                    <span className="text-red-600 block mt-0.5">
                                      ⚠ {tc.error}
                                    </span>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Content */}
                      {isUser ? (
                        <div className="whitespace-pre-wrap break-words leading-relaxed text-white">
                          {m.content}
                        </div>
                      ) : (
                        <div className="leading-relaxed text-[#283128] space-y-1.5">
                          <ReactMarkdown
                            components={{
                              h1: ({ children }) => (
                                <h1 className="text-sm font-bold text-[#283128] mt-2 mb-1 first:mt-0">
                                  {children}
                                </h1>
                              ),
                              h2: ({ children }) => (
                                <h2 className="text-xs sm:text-sm font-bold text-[#3F6B3A] mt-2 mb-1 first:mt-0">
                                  {children}
                                </h2>
                              ),
                              h3: ({ children }) => (
                                <h3 className="text-xs font-semibold text-[#3F6B3A] mt-1.5 mb-0.5 first:mt-0">
                                  {children}
                                </h3>
                              ),
                              p: ({ children }) => (
                                <p className="mb-1 leading-relaxed last:mb-0">{children}</p>
                              ),
                              strong: ({ children }) => (
                                <strong className="font-semibold text-[#1F261F]">{children}</strong>
                              ),
                              ul: ({ children }) => (
                                <ul className="my-1 ml-3 list-disc space-y-0.5 marker:text-[#3F6B3A]">
                                  {children}
                                </ul>
                              ),
                              ol: ({ children }) => (
                                <ol className="my-1 ml-3 list-decimal space-y-0.5 marker:text-[#3F6B3A]">
                                  {children}
                                </ol>
                              ),
                              li: ({ children }) => <li className="pl-0.5">{children}</li>,
                              blockquote: ({ children }) => (
                                <blockquote className="my-1 pl-2 py-0.5 border-l-2 border-[#C8943D] bg-[#F7F4EA] rounded-r text-[11px] text-[#4A5545]">
                                  {children}
                                </blockquote>
                              ),
                              code: ({ children }) => (
                                <code className="px-1 py-0.5 rounded bg-[#F7F4EA] font-mono text-[10px] text-[#283128] border border-[#DDD8C9]">
                                  {children}
                                </code>
                              ),
                              table: ({ children }) => (
                                <div className="overflow-x-auto my-1.5">
                                  <table className="min-w-full text-[11px] border border-[#DDD8C9] divide-y divide-[#DDD8C9]">
                                    {children}
                                  </table>
                                </div>
                              ),
                              th: ({ children }) => (
                                <th className="px-2 py-1 bg-[#F7F4EA] text-left font-bold text-[#65705F]">
                                  {children}
                                </th>
                              ),
                              td: ({ children }) => (
                                <td className="px-2 py-1 border-t border-[#DDD8C9]">{children}</td>
                              ),
                            }}
                          >
                            {m.content}
                          </ReactMarkdown>
                        </div>
                      )}

                      {/* Source References (Requirement 7) */}
                      {!isUser && m.sources && m.sources.length > 0 && (
                        <div className="mt-2 pt-1.5 border-t border-[#DDD8C9]/60 flex flex-wrap items-center gap-1">
                          <span className="text-[10px] font-semibold text-[#65705F]">
                            {t('assistant.sourceLinks')}:
                          </span>
                          {m.sources.map((src: SourceReference, idx: number) => (
                            <Link
                              key={idx}
                              href={src.route}
                              onClick={() => setIsOpen(false)}
                              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#F7F4EA] hover:bg-[#DDD8C9] text-[10px] font-medium text-[#283128] transition-colors border border-[#DDD8C9]"
                            >
                              <span>{src.label}</span>
                              <ExternalLink className="w-2.5 h-2.5 text-[#3F6B3A]" />
                            </Link>
                          ))}
                        </div>
                      )}

                      {/* Timestamp */}
                      <div
                        className={cn(
                          'text-[9px] mt-1',
                          isUser ? 'text-white/70 text-right' : 'text-[#65705F]'
                        )}
                      >
                        {new Date(m.createdAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </div>
                    </div>

                    {isUser && (
                      <div className="w-6 h-6 rounded-full bg-[#3F6B3A] text-white flex items-center justify-center shrink-0 mt-0.5">
                        <User className="w-3.5 h-3.5" />
                      </div>
                    )}
                  </div>
                )
              })
            )}

            {/* Real-time Tool Execution Status / Loading State (Requirement 6) */}
            {isPending && (
              <div className="flex gap-2 items-start">
                <div className="w-6 h-6 rounded-full bg-[#3F6B3A]/10 text-[#3F6B3A] flex items-center justify-center shrink-0 animate-pulse mt-0.5">
                  <Bot className="w-3.5 h-3.5" />
                </div>
                <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl rounded-bl-xs px-3 py-2 shadow-2xs flex items-center gap-2 text-xs text-[#65705F]">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#3F6B3A] shrink-0" />
                  <span className="italic">
                    {pendingStatusText || t('assistant.typing')}
                  </span>
                </div>
              </div>
            )}

            {/* Error Message with Retry option */}
            {errorMessage && (
              <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-start justify-between gap-2">
                <div className="flex items-start gap-1.5 flex-1">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span className="leading-snug">{errorMessage}</span>
                </div>
                {lastUserQuery && (
                  <button
                    type="button"
                    onClick={handleRetry}
                    className="px-2 py-0.5 bg-rose-100 hover:bg-rose-200 text-rose-800 rounded text-[11px] font-bold shrink-0 transition-colors cursor-pointer"
                  >
                    {t('assistant.retry')}
                  </button>
                )}
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Footer Input Area */}
          <div className="p-2.5 bg-[#F7F4EA] border-t border-[#DDD8C9]">
            <form
              onSubmit={(e) => {
                e.preventDefault()
                handleSendMessage()
              }}
              className="flex items-end gap-1.5"
            >
              <div className="flex-1 bg-white border border-[#DDD8C9] focus-within:border-[#3F6B3A] rounded-xl px-2.5 py-1.5 transition-colors shadow-2xs">
                <textarea
                  ref={textareaRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={t('assistant.inputPlaceholder')}
                  disabled={isPending}
                  rows={1}
                  className="w-full bg-transparent resize-none text-xs text-[#283128] placeholder-[#65705F]/60 focus:outline-hidden max-h-24 leading-relaxed"
                  style={{ minHeight: '22px' }}
                />
              </div>

              <button
                type="submit"
                disabled={!input.trim() || isPending}
                className={cn(
                  'h-8.5 w-8.5 rounded-xl flex items-center justify-center transition-all shrink-0 cursor-pointer shadow-xs',
                  input.trim() && !isPending
                    ? 'bg-[#3F6B3A] hover:bg-[#2F562C] text-white active:scale-95'
                    : 'bg-[#DDD8C9]/60 text-[#65705F]/50 cursor-not-allowed'
                )}
                aria-label={t('assistant.send')}
                title={t('assistant.send')}
              >
                {isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin text-white" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
