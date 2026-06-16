# Phase 13: Document Center

> **For agentic workers:** Execute task-by-task.

**Goal:** Build a document management center for uploading, categorizing, and viewing company/employee documents.

**Architecture:** Next.js App Router under `(dashboard)/documents/`, file upload via server action with Prisma storage of metadata (actual storage placeholder to Cloudflare R2 in future).

**Tech Stack:** Next.js 14, TypeScript strict, Prisma, Tailwind CSS

---

## File Structure

```
apps/web/app/(dashboard)/documents/
├── page.tsx                       # Document list with category filter
├── upload/page.tsx                # Upload form
└── [documentId]/page.tsx          # Document detail/preview

apps/web/lib/actions/documents.ts  # Server actions
apps/web/components/documents/
├── document-card.tsx
└── document-type-badge.tsx
```

---

### Task 1: Document Type Badge

```tsx
// apps/web/components/documents/document-type-badge.tsx
const TYPE_CONFIG: Record<string, { label: string; color: string }> = {
  CONTRACT: { label: 'Contract', color: 'bg-blue-100 text-blue-700' },
  PAYSLIP: { label: 'Payslip', color: 'bg-green-100 text-green-700' },
  ID: { label: 'ID Document', color: 'bg-purple-100 text-purple-700' },
  POLICY: { label: 'Policy', color: 'bg-gray-100 text-gray-700' },
  TAX: { label: 'Tax Form', color: 'bg-yellow-100 text-yellow-700' },
  COMPLIANCE: { label: 'Compliance', color: 'bg-orange-100 text-orange-700' },
  OTHER: { label: 'Other', color: 'bg-gray-100 text-gray-500' },
}

export function DocumentTypeBadge({ type }: { type: string }) {
  const config = TYPE_CONFIG[type] ?? TYPE_CONFIG.OTHER
  return (
    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${config.color}`}>
      {config.label}
    </span>
  )
}
```

### Task 2: Document Card

```tsx
// apps/web/components/documents/document-card.tsx
import Link from 'next/link'
import { DocumentTypeBadge } from './document-type-badge'

interface DocumentCardProps {
  id: string
  name: string
  type: string
  fileSize: number | null
  mimeType: string | null
  createdAt: Date | string
  uploadedBy: string | null
}

function formatBytes(bytes: number | null) {
  if (!bytes) return '—'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

const FILE_ICONS: Record<string, string> = {
  'application/pdf': '📄',
  'image/jpeg': '🖼️',
  'image/png': '🖼️',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '📝',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': '📊',
}

export function DocumentCard({ id, name, type, fileSize, mimeType, createdAt, uploadedBy }: DocumentCardProps) {
  const icon = FILE_ICONS[mimeType ?? ''] ?? '📁'
  return (
    <Link href={`/documents/${id}`}
      className="bg-white rounded-lg border border-gray-200 p-4 hover:shadow-md transition-shadow flex items-start gap-3">
      <span className="text-2xl shrink-0">{icon}</span>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-gray-900 truncate">{name}</p>
        <div className="flex items-center gap-2 mt-1">
          <DocumentTypeBadge type={type} />
          <span className="text-xs text-gray-400">{formatBytes(fileSize)}</span>
        </div>
        <p className="text-xs text-gray-400 mt-1">
          {new Date(createdAt).toLocaleDateString()}
          {uploadedBy ? ` · ${uploadedBy}` : ''}
        </p>
      </div>
    </Link>
  )
}
```

### Task 3: Server Actions

```ts
// apps/web/lib/actions/documents.ts
'use server'

import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'

const uploadDocSchema = z.object({
  name: z.string().min(1, 'Name required'),
  type: z.string().min(1, 'Type required'),
  employeeId: z.string().optional(),
  description: z.string().optional(),
})

export async function uploadDocument(formData: FormData) {
  const session = await getServerSession(authOptions)
  if (!session) throw new Error('Unauthorized')

  const data = uploadDocSchema.parse({
    name: formData.get('name'),
    type: formData.get('type'),
    employeeId: formData.get('employeeId') || undefined,
    description: formData.get('description') || undefined,
  })

  const file = formData.get('file') as File | null
  const mimeType = file?.type ?? null
  const fileSize = file?.size ?? null

  // In production: upload file to Cloudflare R2 here
  // const storageKey = await uploadToR2(file)
  const storageKey = `documents/${session.user.companyId}/${Date.now()}-${data.name}`

  await prisma.document.create({
    data: {
      name: data.name,
      type: data.type,
      storageKey,
      mimeType,
      fileSize: fileSize ? BigInt(fileSize) : null,
      description: data.description,
      companyId: session.user.companyId,
      employeeId: data.employeeId ?? null,
      uploadedBy: session.user.id,
    },
  })

  revalidatePath('/documents')
}

export async function deleteDocument(formData: FormData) {
  const session = await getServerSession(authOptions)
  if (!session) throw new Error('Unauthorized')

  const roles = ['SUPER_ADMIN', 'COMPANY_ADMIN', 'HR_MANAGER']
  if (!roles.includes(session.user.role)) throw new Error('Forbidden')

  const documentId = formData.get('documentId') as string

  await prisma.document.deleteMany({
    where: { id: documentId, companyId: session.user.companyId },
  })

  revalidatePath('/documents')
}
```

### Task 4: Documents List Page

```tsx
// apps/web/app/(dashboard)/documents/page.tsx
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { DocumentCard } from '@/components/documents/document-card'

const DOCUMENT_TYPES = ['CONTRACT', 'PAYSLIP', 'ID', 'POLICY', 'TAX', 'COMPLIANCE', 'OTHER']

export default async function DocumentsPage({
  searchParams,
}: {
  searchParams: { type?: string }
}) {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  const documents = await prisma.document.findMany({
    where: {
      companyId: session.user.companyId,
      ...(searchParams.type ? { type: searchParams.type } : {}),
    },
    include: { uploader: { select: { email: true } } },
    orderBy: { createdAt: 'desc' },
    take: 50,
  })

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-gray-900">Documents</h1>
        <Link href="/documents/upload"
          className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700">
          Upload Document
        </Link>
      </div>

      {/* Type filter */}
      <div className="flex flex-wrap gap-2">
        <Link href="/documents"
          className={`px-3 py-1 rounded-full text-xs font-medium ${!searchParams.type ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
          All
        </Link>
        {DOCUMENT_TYPES.map(t => (
          <Link key={t} href={`/documents?type=${t}`}
            className={`px-3 py-1 rounded-full text-xs font-medium ${searchParams.type === t ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
            {t.replace('_', ' ')}
          </Link>
        ))}
      </div>

      {documents.length === 0 ? (
        <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
          <p className="text-sm text-gray-400">No documents yet.</p>
          <Link href="/documents/upload" className="mt-2 text-sm text-blue-600 hover:text-blue-800">
            Upload your first document →
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {documents.map(doc => (
            <DocumentCard
              key={doc.id}
              id={doc.id}
              name={doc.name}
              type={doc.type}
              fileSize={doc.fileSize ? Number(doc.fileSize) : null}
              mimeType={doc.mimeType}
              createdAt={doc.createdAt}
              uploadedBy={doc.uploader?.email ?? null}
            />
          ))}
        </div>
      )}
    </div>
  )
}
```

### Task 5: Upload Page

```tsx
// apps/web/app/(dashboard)/documents/upload/page.tsx
import { uploadDocument } from '@/lib/actions/documents'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { redirect } from 'next/navigation'

const DOCUMENT_TYPES = ['CONTRACT', 'PAYSLIP', 'ID', 'POLICY', 'TAX', 'COMPLIANCE', 'OTHER']

export default async function UploadDocumentPage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  return (
    <div className="space-y-6 max-w-lg">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Upload Document</h1>
      </div>

      <form action={uploadDocument} encType="multipart/form-data"
        className="bg-white rounded-lg border border-gray-200 p-6 space-y-5">
        <div>
          <label className="block text-sm font-medium text-gray-700">Document Name *</label>
          <input name="name" required
            className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">Type *</label>
          <select name="type" required
            className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
            {DOCUMENT_TYPES.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">File *</label>
          <input name="file" type="file" required accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg"
            className="mt-1 block w-full text-sm text-gray-700 file:mr-3 file:px-3 file:py-1.5 file:rounded file:border-0 file:text-sm file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100" />
          <p className="mt-1 text-xs text-gray-400">PDF, Word, Excel, or images. Max 10MB.</p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">Description</label>
          <textarea name="description" rows={2}
            className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>

        <div className="flex gap-3 pt-2">
          <button type="submit"
            className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700">
            Upload
          </button>
          <a href="/documents" className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200">
            Cancel
          </a>
        </div>
      </form>
    </div>
  )
}
```

### Task 6: Document Detail Page

```tsx
// apps/web/app/(dashboard)/documents/[documentId]/page.tsx
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { redirect, notFound } from 'next/navigation'
import { DocumentTypeBadge } from '@/components/documents/document-type-badge'
import { deleteDocument } from '@/lib/actions/documents'

export default async function DocumentDetailPage({ params }: { params: { documentId: string } }) {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  const doc = await prisma.document.findFirst({
    where: { id: params.documentId, companyId: session.user.companyId },
    include: { uploader: { select: { email: true } } },
  })

  if (!doc) notFound()

  const isAdmin = ['SUPER_ADMIN', 'COMPANY_ADMIN', 'HR_MANAGER'].includes(session.user.role)

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">{doc.name}</h1>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 p-6 space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-xs text-gray-500">Type</p>
            <div className="mt-1"><DocumentTypeBadge type={doc.type} /></div>
          </div>
          <div>
            <p className="text-xs text-gray-500">Uploaded</p>
            <p className="text-sm text-gray-900 mt-1">{new Date(doc.createdAt).toLocaleDateString()}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Uploaded by</p>
            <p className="text-sm text-gray-900 mt-1">{doc.uploader?.email ?? '—'}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Size</p>
            <p className="text-sm text-gray-900 mt-1">
              {doc.fileSize ? `${(Number(doc.fileSize) / 1024).toFixed(1)} KB` : '—'}
            </p>
          </div>
        </div>

        {doc.description && (
          <div>
            <p className="text-xs text-gray-500">Description</p>
            <p className="text-sm text-gray-700 mt-1">{doc.description}</p>
          </div>
        )}

        <div className="border-t border-gray-100 pt-4">
          <p className="text-xs text-gray-400 font-mono">{doc.storageKey}</p>
        </div>
      </div>

      {isAdmin && (
        <form action={deleteDocument}>
          <input type="hidden" name="documentId" value={doc.id} />
          <button type="submit"
            className="px-3 py-1.5 text-xs font-medium text-red-600 border border-red-200 rounded-lg hover:bg-red-50">
            Delete Document
          </button>
        </form>
      )}
    </div>
  )
}
```

### Task 7: Commit

```bash
git add apps/web/app/(dashboard)/documents apps/web/lib/actions/documents.ts apps/web/components/documents
git commit -m "feat: add document center with upload, categorization, and document management"
```
