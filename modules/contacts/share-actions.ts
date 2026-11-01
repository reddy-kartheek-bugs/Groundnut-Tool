'use server'

import { getOrCreateContactShareToken as getOrCreateToken, rotateContactShareTokenAction as rotateToken } from './share'

export async function getOrCreateContactShareToken(contactId: string): Promise<string> {
  return getOrCreateToken(contactId)
}

export async function rotateContactShareTokenAction(contactId: string) {
  return rotateToken(contactId)
}

