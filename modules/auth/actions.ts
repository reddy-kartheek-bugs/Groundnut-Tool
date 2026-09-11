'use server'

import bcrypt from 'bcryptjs'
import { redirect } from 'next/navigation'
import { loginSchema } from './rules'
import { getUserByEmail } from './queries'
import { createSession, destroySession } from '@/lib/auth'

export type AuthState = {
  error?: string
  fieldErrors?: {
    email?: string[]
    password?: string[]
  }
  success?: boolean
}

export async function loginAction(prevState: AuthState | null, formData: FormData): Promise<AuthState> {
  const rawData = {
    email: formData.get('email') as string,
    password: formData.get('password') as string,
  }

  const validated = loginSchema.safeParse(rawData)

  if (!validated.success) {
    return {
      fieldErrors: validated.error.flatten().fieldErrors,
    }
  }

  const { email, password } = validated.data

  try {
    const user = await getUserByEmail(email)

    if (!user) {
      return {
        error: 'Invalid email address or password.',
      }
    }

    const passwordsMatch = await bcrypt.compare(password, user.passwordHash)

    if (!passwordsMatch) {
      return {
        error: 'Invalid email address or password.',
      }
    }

    await createSession(user.id, user.email, user.name)
  } catch (error) {
    console.error('Login action error:', error)
    return {
      error: 'An unexpected error occurred during login. Please try again.',
    }
  }

  redirect('/')
}

export async function logoutAction() {
  await destroySession()
  redirect('/login')
}
