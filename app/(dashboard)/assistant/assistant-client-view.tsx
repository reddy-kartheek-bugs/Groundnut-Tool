'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import Link from 'next/link'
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
  Shield,
  ChevronDown,
  ChevronUp,
} from 'lucide-react'
import { useTranslation } from '@/lib/i18n/context'
import { sendAssistantMessageAction } from '@/modules/ai/actions'
import { ChatMessage, SourceReference } from '@/modules/ai/types'

interface AssistantClientViewProps {
  userName: string
  userRole: 'ADMIN' | 'DATA_ENTRY'
  userEmail: string
  userId?: string
  tenantId?: string
  isLiveProviderConfigured?: boolean
  activeProviderType?: string
  activeProviderName?: string
}

function generateClientMessageId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`
}

export default function AssistantClientView({
  userName,
  userRole,
  userId = '',
  tenantId = '',
  isLiveProviderConfigured = false,
  activeProviderName = 'Development Mock',
}: AssistantClientViewProps) {
  const { t } = useTranslation()
  const storageKey = `farmsaas_ai_assistant_history_${tenantId}_${userId}`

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
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [expandedTools, setExpandedTools] = useState<Record<string, boolean>>({})

  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Auto-save session chat history scoped to tenant and user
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
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isPending, storageKey])

  const allStarterPrompts = [
    { label: t('assistant.starterStock'), query: t('assistant.starterStock'), adminOnly: false },
    { label: t('assistant.starterPurchaseProfit'), query: t('assistant.starterPurchaseProfit'), adminOnly: true },
    { label: t('assistant.starterTraceability'), query: t('assistant.starterTraceability'), adminOnly: false },
    { label: t('assistant.starterProcurement'), query: t('assistant.starterProcurement'), adminOnly: true },
    { label: t('assistant.starterExpenses'), query: t('assistant.starterExpenses'), adminOnly: true },
    { label: t('assistant.starterMarketPrice'), query: t('assistant.starterMarketPrice'), adminOnly: true },
    { label: t('assistant.starterComparison'), query: t('assistant.starterComparison'), adminOnly: true },
    { label: t('assistant.starterReceivables'), query: t('assistant.starterReceivables'), adminOnly: true },
    { label: t('assistant.starterPayables'), query: t('assistant.starterPayables'), adminOnly: true },
    { label: t('assistant.starterProfit'), query: t('assistant.starterProfit'), adminOnly: true },
    { label: t('assistant.starterProcessing'), query: t('assistant.starterProcessing'), adminOnly: false },
    { label: t('assistant.starterTasks'), query: t('assistant.starterTasks'), adminOnly: false },
  ]

  const starterPrompts =
    userRole === 'ADMIN'
      ? allStarterPrompts
      : allStarterPrompts.filter((p) => !p.adminOnly)

  const handleSendMessage = useCallback(async (textToSend?: string) => {
    const query = (textToSend || input).trim()
    if (!query || isPending) return

    setErrorMessage(null)
    setInput('')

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
        setErrorMessage(response.error || 'Failed to get a response from the assistant.')
      }
    } catch (err) {
      console.error('[AssistantClientView] Send error:', err)
      setErrorMessage(
        err instanceof Error ? err.message : 'An error occurred while sending your message.'
      )
    } finally {
      setIsPending(false)
      inputRef.current?.focus()
    }
  }, [input, isPending, messages])

  const handleClearChat = () => {
    setMessages([])
    setErrorMessage(null)
    try {
      sessionStorage.removeItem(storageKey)
    } catch {
      // Ignore
    }
    inputRef.current?.focus()
  }

  const toggleTools = (messageId: string) => {
    setExpandedTools((prev) => ({
      ...prev,
      [messageId]: !prev[messageId],
    }))
  }

  return (
    <div className="flex flex-col h-[calc(100vh-5rem)] max-w-5xl mx-auto px-2 sm:px-4 py-3">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 mb-2 border-b border-[#DDD8C9]">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-[#3F6B3A]/10 text-[#3F6B3A]">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold text-[#283128] tracking-tight">
                {t('assistant.title')}
              </h1>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded-full bg-[#3F6B3A]/10 text-[#3F6B3A]">
                <Shield className="w-3 h-3" />
                {userRole === 'ADMIN' ? 'Owner / Admin' : 'Data Entry'}
              </span>
              {!isLiveProviderConfigured ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded-full bg-[#C8943D]/15 text-[#8A5A32] border border-[#C8943D]/30">
                  <AlertCircle className="w-3 h-3 text-[#C8943D]" />
                  {t('assistant.devModeBadge')}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded-full bg-[#3F6B3A]/10 text-[#3F6B3A] border border-[#3F6B3A]/30">
                  <CheckCircle2 className="w-3 h-3 text-[#3F6B3A]" />
                  {t('assistant.liveModeBadge')} ({activeProviderName})
                </span>
              )}
            </div>
            <p className="text-xs text-[#65705F]">
              {userName ? `${userName} • ` : ''}{t('assistant.subtitle')}
            </p>
          </div>
        </div>

        {messages.length > 0 && (
          <button
            onClick={handleClearChat}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#65705F] hover:text-[#283128] bg-white border border-[#DDD8C9] rounded-lg shadow-xs hover:bg-[#F7F4EA] transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {t('assistant.clearConversation')}
          </button>
        )}
      </div>

      {/* Development Mode Notice Banner */}
      {!isLiveProviderConfigured && (
        <div className="flex items-start gap-2.5 px-3 py-2 rounded-xl bg-[#FFFDF7] border border-[#C8943D]/40 text-[#8A5A32] shadow-xs mb-2 text-xs">
          <AlertCircle className="w-4 h-4 text-[#C8943D] shrink-0 mt-0.5" />
          <div className="flex-1 space-y-0.5">
            <div className="font-semibold text-[#8A5A32]">
              {t('assistant.devModeTitle')} — {activeProviderName}
            </div>
            <div className="text-[#65705F] leading-relaxed">
              {t('assistant.devModeBanner')}
            </div>
          </div>
        </div>
      )}

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto space-y-4 pr-1 mb-3 scroll-smooth">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col justify-center items-center text-center p-4 sm:p-8">
            <div className="w-12 h-12 rounded-2xl bg-[#C8943D]/15 text-[#C8943D] flex items-center justify-center mb-3">
              <Bot className="w-6 h-6" />
            </div>
            <h2 className="text-base sm:text-lg font-semibold text-[#283128] mb-1">
              {t('assistant.emptyStateTitle')}
            </h2>
            <p className="text-xs sm:text-sm text-[#65705F] max-w-md mb-6">
              {t('assistant.emptyStateSubtitle')}
            </p>

            {/* Starter Prompt Chips */}
            <div className="flex flex-wrap justify-center gap-2 max-w-2xl">
              {starterPrompts.map((p, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSendMessage(p.query)}
                  className="text-xs sm:text-sm font-medium px-3 py-1.5 rounded-full bg-white hover:bg-[#F7F4EA] text-[#283128] border border-[#DDD8C9] hover:border-[#3F6B3A] shadow-2xs transition-all text-left"
                >
                  {p.label}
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
                className={`flex gap-2.5 sm:gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                {!isUser && (
                  <div className="w-8 h-8 rounded-full bg-[#3F6B3A]/10 text-[#3F6B3A] flex items-center justify-center shrink-0 mt-0.5">
                    <Bot className="w-4 h-4" />
                  </div>
                )}

                <div
                  className={`max-w-[85%] sm:max-w-[78%] rounded-2xl px-3.5 py-3 shadow-2xs ${
                    isUser
                      ? 'bg-[#3F6B3A] text-white rounded-br-xs'
                      : 'bg-[#FFFDF7] text-[#283128] border border-[#DDD8C9] rounded-bl-xs'
                  }`}
                >
                  {/* Tool Call Activity Pill (for Assistant messages) */}
                  {!isUser && m.toolCalls && m.toolCalls.length > 0 && (
                    <div className="mb-2.5 pb-2 border-b border-[#DDD8C9]/70">
                      <button
                        onClick={() => toggleTools(m.id)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#3F6B3A] bg-[#3F6B3A]/10 px-2 py-0.5 rounded-md hover:bg-[#3F6B3A]/20 transition-colors"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#3F6B3A]" />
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
                        <div className="mt-2 text-xs space-y-1.5 bg-[#F7F4EA] p-2 rounded-lg text-[#283128]">
                          {m.toolCalls.map((tc, idx) => (
                            <div key={idx} className="font-mono text-[11px]">
                              <span className="font-bold text-[#3F6B3A]">● {tc.toolName}</span>
                              {Object.keys(tc.args).length > 0 && (
                                <span className="text-[#65705F] ml-1">
                                  ({JSON.stringify(tc.args)})
                                </span>
                              )}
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

                  {/* Message Text Content */}
                  {isUser ? (
                    <div className="text-sm leading-relaxed whitespace-pre-wrap break-words text-white">
                      {m.content}
                    </div>
                  ) : (
                    <div className="text-sm leading-relaxed text-[#283128] space-y-2">
                      <ReactMarkdown
                        components={{
                          h1: ({ children }) => (
                            <h1 className="text-base sm:text-lg font-bold text-[#283128] mt-3 mb-1.5 first:mt-0">
                              {children}
                            </h1>
                          ),
                          h2: ({ children }) => (
                            <h2 className="text-sm sm:text-base font-bold text-[#3F6B3A] mt-2.5 mb-1.5 first:mt-0">
                              {children}
                            </h2>
                          ),
                          h3: ({ children }) => (
                            <h3 className="text-sm sm:text-base font-semibold text-[#3F6B3A] mt-2.5 mb-1 first:mt-0">
                              {children}
                            </h3>
                          ),
                          h4: ({ children }) => (
                            <h4 className="text-xs sm:text-sm font-semibold text-[#4A5545] mt-2 mb-1 first:mt-0">
                              {children}
                            </h4>
                          ),
                          p: ({ children }) => (
                            <p className="mb-2 text-sm leading-relaxed text-[#283128] last:mb-0">
                              {children}
                            </p>
                          ),
                          strong: ({ children }) => (
                            <strong className="font-semibold text-[#1F261F]">
                              {children}
                            </strong>
                          ),
                          em: ({ children }) => (
                            <em className="italic text-[#4A5545]">{children}</em>
                          ),
                          ul: ({ children }) => (
                            <ul className="my-2 ml-4 list-disc space-y-1 text-sm text-[#283128] marker:text-[#3F6B3A]">
                              {children}
                            </ul>
                          ),
                          ol: ({ children }) => (
                            <ol className="my-2 ml-4 list-decimal space-y-1 text-sm text-[#283128] marker:text-[#3F6B3A]">
                              {children}
                            </ol>
                          ),
                          li: ({ children }) => (
                            <li className="pl-0.5 leading-relaxed">{children}</li>
                          ),
                          blockquote: ({ children }) => (
                            <blockquote className="my-2 pl-3 py-1.5 border-l-3 border-[#C8943D] bg-[#F7F4EA] rounded-r-md text-xs sm:text-sm text-[#4A5545]">
                              {children}
                            </blockquote>
                          ),
                          code: ({ children }) => (
                            <code className="px-1.5 py-0.5 rounded bg-[#F7F4EA] font-mono text-xs text-[#283128] border border-[#DDD8C9]">
                              {children}
                            </code>
                          ),
                        }}
                      >
                        {m.content}
                      </ReactMarkdown>
                    </div>
                  )}

                  {/* Source Links (for Assistant messages) */}
                  {!isUser && m.sources && m.sources.length > 0 && (
                    <div className="mt-3 pt-2.5 border-t border-[#DDD8C9] flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] font-semibold text-[#65705F]">
                        {t('assistant.sourceLinks')}:
                      </span>
                      {m.sources.map((src: SourceReference, idx: number) => (
                        <Link
                          key={idx}
                          href={src.route}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#F7F4EA] hover:bg-[#DDD8C9] text-[11px] font-medium text-[#283128] transition-colors border border-[#DDD8C9]"
                        >
                          <span>{src.label}</span>
                          <ExternalLink className="w-2.5 h-2.5 text-[#3F6B3A]" />
                        </Link>
                      ))}
                    </div>
                  )}

                  {/* Timestamp */}
                  <div
                    className={`text-[10px] mt-1.5 ${
                      isUser ? 'text-white/70 text-right' : 'text-[#65705F]'
                    }`}
                  >
                    {new Date(m.createdAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </div>
                </div>

                {isUser && (
                  <div className="w-8 h-8 rounded-full bg-[#3F6B3A] text-white flex items-center justify-center shrink-0 mt-0.5">
                    <User className="w-4 h-4" />
                  </div>
                )}
              </div>
            )
          })
        )}

        {/* Loading Indicator */}
        {isPending && (
          <div className="flex gap-2.5 sm:gap-3 items-start">
            <div className="w-8 h-8 rounded-full bg-[#3F6B3A]/10 text-[#3F6B3A] flex items-center justify-center shrink-0 animate-pulse">
              <Bot className="w-4 h-4" />
            </div>
            <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl rounded-bl-xs px-3.5 py-3 shadow-2xs flex items-center gap-2 text-xs text-[#65705F]">
              <Loader2 className="w-4 h-4 animate-spin text-[#3F6B3A]" />
              <span>{t('assistant.typing')}</span>
            </div>
          </div>
        )}

        {/* Error Notification */}
        {errorMessage && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-red-50 text-red-800 border border-red-200 text-xs">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
            <span className="flex-1">{errorMessage}</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Bottom Input Area */}
      <div className="border-t border-[#DDD8C9] pt-2">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            handleSendMessage()
          }}
          className="relative flex items-center gap-2"
        >
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t('assistant.inputPlaceholder')}
            disabled={isPending}
            className="flex-1 bg-white border border-[#DDD8C9] focus:border-[#3F6B3A] focus:ring-1 focus:ring-[#3F6B3A] rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-[#283128] placeholder-[#65705F] shadow-xs outline-hidden transition-all disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={isPending || !input.trim()}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#3F6B3A] hover:bg-[#2F562C] text-white text-xs sm:text-sm font-semibold shadow-xs transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            {isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
            <span className="hidden sm:inline">{t('assistant.send')}</span>
          </button>
        </form>
        <p className="text-[11px] text-[#65705F] text-center mt-1.5">
          {t('assistant.disclaimer')}
        </p>
      </div>
    </div>
  )
}
