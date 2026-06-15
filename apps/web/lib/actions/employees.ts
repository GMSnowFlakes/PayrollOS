'use server'

import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { revalidatePath } from 'next/cache'
import { createEmployeeSchema, updateEmployeeStatusSchema } from '@/lib/validations/employee'
import { redirect } from 'next/navigation'

export async function createEmployee(formData: FormData) {
  const session = await getServerSession(authOptions)
  if (!session) throw new Error('Unauthorized')

  const raw = Object.fromEntries(formData)
  const data = createEmployeeSchema.parse(raw)

  const employee = await prisma.$transaction(async (tx) => {
    const emp = await tx.employee.create({
      data: {
        companyId: session.user.companyId,
        employeeNumber: data.employeeNumber,
        hireDate: new Date(data.hireDate),
        status: data.status,
      },
    })

    await tx.employeeProfile.create({
      data: {
        employeeId: emp.id,
        firstName: data.firstName,
        lastName: data.lastName,
        dateOfBirth: data.dateOfBirth ? new Date(data.dateOfBirth) : null,
        nationality: data.nationality ?? null,
      },
    })

    await tx.compensationHistory.create({
      data: {
        employeeId: emp.id,
        effectiveDate: new Date(data.hireDate),
        baseSalary: parseFloat(data.baseSalary),
        currency: data.currency,
        payFrequency: data.payFrequency,
      },
    })

    return emp
  })

  revalidatePath('/employees')
  redirect(`/employees/${employee.id}`)
}

export async function updateEmployeeStatus(formData: FormData) {
  const session = await getServerSession(authOptions)
  if (!session) throw new Error('Unauthorized')

  const data = updateEmployeeStatusSchema.parse(Object.fromEntries(formData))

  // Verify employee belongs to this company
  const employee = await prisma.employee.findFirst({
    where: { id: data.employeeId, companyId: session.user.companyId },
  })
  if (!employee) throw new Error('Employee not found')

  await prisma.employee.update({
    where: { id: data.employeeId },
    data: {
      status: data.status,
      terminationDate: data.terminationDate ? new Date(data.terminationDate) : undefined,
    },
  })

  revalidatePath(`/employees/${data.employeeId}`)
}
