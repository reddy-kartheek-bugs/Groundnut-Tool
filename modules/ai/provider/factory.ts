import { AIProviderType, getAIConfig, isLiveAIConfigured } from '../config'
import { LLMProvider } from '../types'
import { GeminiProvider } from './gemini'
import { MockProvider } from './mock'
import { OpenAIProvider } from './openai'

let providerOverride: LLMProvider | null = null

export function setLLMProviderOverride(provider: LLMProvider | null) {
  providerOverride = provider
}

export function getLLMProvider(): LLMProvider {
  if (providerOverride) {
    return providerOverride
  }

  const config = getAIConfig()

  if (config.provider === 'gemini') {
    return new GeminiProvider()
  }

  if (config.provider === 'openai') {
    return new OpenAIProvider()
  }

  return new MockProvider()
}

/**
 * Returns public, safe metadata regarding active AI provider status.
 * Never exposes API keys or server secrets.
 */
export function getAIProviderStatus(): {
  configured: boolean
  providerType: AIProviderType
  providerName: string
  model: string
} {
  const config = getAIConfig()
  const provider = getLLMProvider()

  return {
    configured: isLiveAIConfigured(),
    providerType: provider.type,
    providerName: provider.name,
    model: config.model,
  }
}

export function isAIProviderConfigured(): boolean {
  return isLiveAIConfigured()
}
