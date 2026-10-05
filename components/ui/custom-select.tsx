'use client'

import { useState, useRef, useEffect } from 'react'
import { ChevronDown, Search, Check, PlusCircle, X } from 'lucide-react'
import Link from 'next/link'
import { cn } from '@/lib/utils'

export interface SelectOption {
  id?: string
  value?: string
  label: string
  subtitle?: string
  sublabel?: string
  badge?: string
  badgeColor?: 'green' | 'gold' | 'blue' | 'stone' | 'red' | 'purple'
}

interface CustomSelectProps {
  name?: string
  value?: string
  defaultValue?: string
  onChange?: (value: string) => void
  options: SelectOption[]
  placeholder?: string
  required?: boolean
  searchable?: boolean
  allowClear?: boolean
  addNewUrl?: string
  addNewLabel?: string
  className?: string
  disabled?: boolean
  size?: 'sm' | 'md'
}

export default function CustomSelect({
  name,
  value,
  defaultValue,
  onChange,
  options,
  placeholder = 'Select an option...',
  required = false,
  searchable,
  allowClear = false,
  addNewUrl,
  addNewLabel = 'Add New',
  className,
  disabled = false,
  size = 'md',
}: CustomSelectProps) {
  const isControlled = value !== undefined
  const [internalValue, setInternalValue] = useState<string>(defaultValue ?? '')
  const [isOpen, setIsOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const containerRef = useRef<HTMLDivElement>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)

  const currentValue = isControlled ? value : internalValue
  const isSearchable = searchable !== undefined ? searchable : options.length > 7
  const selectedOption = options.find((opt) => (opt.id ?? opt.value) === currentValue)

  // Close on outside click or Escape key
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false)
        setSearchQuery('')
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsOpen(false)
        setSearchQuery('')
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [])

  // Auto focus search input when opened
  useEffect(() => {
    if (isOpen && isSearchable && searchInputRef.current) {
      searchInputRef.current.focus()
    }
  }, [isOpen, isSearchable])

  // Filter options based on search query
  const filteredOptions = options.filter((opt) => {
    if (!searchQuery.trim()) return true
    const q = searchQuery.toLowerCase()
    const sub = opt.subtitle || opt.sublabel
    return (
      opt.label.toLowerCase().includes(q) ||
      (sub && sub.toLowerCase().includes(q)) ||
      (opt.badge && opt.badge.toLowerCase().includes(q))
    )
  })

  const handleSelect = (optionId: string) => {
    if (!isControlled) {
      setInternalValue(optionId)
    }
    onChange?.(optionId)
    setIsOpen(false)
    setSearchQuery('')
  }

  const getBadgeStyle = (color?: string) => {
    switch (color) {
      case 'green':
        return 'bg-[#3F6B3A]/10 text-[#3F6B3A] border-[#3F6B3A]/20'
      case 'gold':
        return 'bg-[#C8943D]/10 text-[#C8943D] border-[#C8943D]/20'
      case 'blue':
        return 'bg-sky-50 text-sky-700 border-sky-200'
      case 'red':
        return 'bg-red-50 text-red-700 border-red-200'
      case 'purple':
        return 'bg-purple-50 text-purple-700 border-purple-200'
      default:
        return 'bg-stone-100 text-[#65705F] border-stone-200'
    }
  }

  const isSmall = size === 'sm'

  return (
    <div ref={containerRef} className={cn('relative w-full', className)}>
      {/* Hidden input for standard form submission */}
      {name && <input type="hidden" name={name} value={currentValue} required={required} />}

      {/* Trigger Button */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setIsOpen(!isOpen)}
        className={cn(
          'w-full bg-[#FFFDF7] border text-left flex items-center justify-between transition-all cursor-pointer shadow-xs',
          isSmall ? 'px-3 py-1.5 text-xs rounded-lg' : 'px-3.5 py-2.5 text-sm rounded-xl',
          isOpen
            ? 'border-[#3F6B3A] ring-2 ring-[#3F6B3A]/20'
            : 'border-[#DDD8C9] hover:border-[#3F6B3A]',
          disabled && 'opacity-60 cursor-not-allowed bg-[#F7F4EA]'
        )}
      >
        <div className="flex-1 min-w-0 pr-2">
          {selectedOption ? (
            <div className="flex items-center gap-2 flex-wrap">
              <span className={cn('font-semibold text-[#283128] truncate', isSmall ? 'text-xs' : 'text-sm')}>
                {selectedOption.label}
              </span>
              {(selectedOption.subtitle || selectedOption.sublabel) && (
                <span className={cn('text-[#65705F] truncate', isSmall ? 'text-[10px]' : 'text-xs')}>
                  · {selectedOption.subtitle || selectedOption.sublabel}
                </span>
              )}
              {selectedOption.badge && (
                <span
                  className={cn(
                    'font-bold px-1.5 py-0.5 rounded border uppercase tracking-wider',
                    isSmall ? 'text-[9px]' : 'text-[10px]',
                    getBadgeStyle(selectedOption.badgeColor)
                  )}
                >
                  {selectedOption.badge}
                </span>
              )}
            </div>
          ) : (
            <span className={cn('text-[#65705F]/70 font-medium', isSmall ? 'text-xs' : 'text-sm')}>
              {placeholder}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0 text-[#65705F]">
          {allowClear && selectedOption && (selectedOption.id ?? selectedOption.value) !== '' && !required && (
            <span
              role="button"
              onClick={(e) => {
                e.stopPropagation()
                setInternalValue('')
                onChange?.('')
              }}
              className="p-1 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors"
              title="Clear selection"
            >
              <X className={cn(isSmall ? 'w-3 h-3' : 'w-3.5 h-3.5')} />
            </span>
          )}
          <ChevronDown
            className={cn(
              'transition-transform duration-200 text-[#3F6B3A]',
              isSmall ? 'w-3.5 h-3.5' : 'w-4 h-4',
              isOpen && 'rotate-180'
            )}
          />
        </div>
      </button>

      {/* Floating Dropdown Popover */}
      {isOpen && (
        <div className="absolute z-50 left-0 right-0 mt-1.5 bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl shadow-xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-100 max-h-72 flex flex-col">
          {/* Search Header */}
          {isSearchable && (
            <div className="p-2 border-b border-[#DDD8C9]/70 bg-[#F7F4EA]/50 shrink-0">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-[#65705F]" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by name, location, type..."
                  className="w-full pl-8 pr-3 py-1.5 bg-white border border-[#DDD8C9] rounded-lg text-xs font-medium text-[#283128] placeholder-[#65705F]/60 focus:outline-none focus:border-[#3F6B3A] focus:ring-1 focus:ring-[#3F6B3A]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-[#65705F] hover:text-[#283128]"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Options List */}
          <div className="overflow-y-auto flex-1 p-1 space-y-0.5">
            {filteredOptions.length === 0 ? (
              <div className="py-6 px-4 text-center text-xs text-[#65705F]">
                <p className="font-semibold text-[#283128]">No matches found</p>
                <p className="mt-0.5 text-[11px]">Try typing a different name or location</p>
              </div>
            ) : (
              filteredOptions.map((opt, index) => {
                const optValue = opt.value ?? opt.id ?? ''
                const isSelected = optValue === currentValue
                const sub = opt.subtitle || opt.sublabel
                const uniqueKey = `${opt.id ?? opt.value ?? 'opt'}-${index}`
                return (
                  <button
                    key={uniqueKey}
                    type="button"
                    onClick={() => handleSelect(optValue)}
                    className={cn(
                      'w-full px-3 py-2 rounded-lg text-left text-xs flex items-center justify-between transition-colors cursor-pointer group',
                      isSelected
                        ? 'bg-[#3F6B3A] text-white font-bold'
                        : 'text-[#283128] hover:bg-[#F7F4EA]'
                    )}
                  >
                    <div className="flex items-center gap-2 min-w-0 pr-2">
                      <span className={cn('font-semibold truncate', isSelected ? 'text-white' : 'text-[#283128]')}>
                        {opt.label}
                      </span>
                      {sub && (
                        <span
                          className={cn(
                            'truncate text-[11px]',
                            isSelected ? 'text-white/80' : 'text-[#65705F]'
                          )}
                        >
                          · {sub}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {opt.badge && (
                        <span
                          className={cn(
                            'text-[9px] font-bold px-1.5 py-0.5 rounded border uppercase tracking-wider',
                            isSelected
                              ? 'bg-white/20 text-white border-white/30'
                              : getBadgeStyle(opt.badgeColor)
                          )}
                        >
                          {opt.badge}
                        </span>
                      )}
                      {isSelected && <Check className="w-4 h-4 text-white shrink-0 ml-1" />}
                    </div>
                  </button>
                )
              })
            )}
          </div>

          {/* Optional Quick Add Footer */}
          {addNewUrl && (
            <div className="p-2 border-t border-[#DDD8C9]/70 bg-[#F7F4EA]/40 shrink-0">
              <Link
                href={addNewUrl}
                target="_blank"
                className="w-full flex items-center justify-center gap-1.5 py-1.5 text-xs font-bold text-[#3F6B3A] hover:text-[#2F562C] hover:bg-[#3F6B3A]/5 rounded-lg transition-colors"
                onClick={() => setIsOpen(false)}
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>{addNewLabel}</span>
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
