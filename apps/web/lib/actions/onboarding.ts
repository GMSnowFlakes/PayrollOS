'use server'

import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { revalidatePath } from 'next/cache'

// OnboardingTask model does not exist in schema.
// These actions are stubs that revalidate the path.
// When the model is added, replace with real DB calls.

export async function createOnboardingTasks(formData: FormData) {
  const session = await getServerSession(authOptions)
  if (!session) throw new Error('Unauthorized')

  const employeeId = formData.get('employeeId') as string
  revalidatePath(`/onboarding/${employeeId}`)
}

export async function completeOnboardingTask(formData: FormData) {
  const session = await getServerSession(authOptions)
  if (!session) throw new Error('Unauthorized')

  const employeeId = formData.get('employeeId') as string
  revalidatePath(`/onboarding/${employeeId}`)
}
