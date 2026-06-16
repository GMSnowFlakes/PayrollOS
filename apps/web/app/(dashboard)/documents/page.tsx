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
  searchParams?: { type?: string }
}) {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  const typeFilter = searchParams?.type

  const documents = await prisma.document.findMany({
    where: {
      companyId: session.user.companyId,
      deletedAt: null,
      ...(typeFilter ? { type: typeFilter } : {}),
    },
    orderBy: { createdAt: 'desc' },
    take: 50,
  })

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-gray-900">Documents</h1>
        <Link
          href="/documents/upload"
          className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
        >
          Upload Document
        </Link>
      </div>

      {/* Type filter */}
      <div className="flex flex-wrap gap-2">
        <Link
          href="/documents"
          className={`px-3 py-1 rounded-full text-xs font-medium ${
            !typeFilter ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          }`}
        >
          All
        </Link>
        {DOCUMENT_TYPES.map((t) => (
          <Link
            key={t}
            href={`/documents?type=${t}`}
            className={`px-3 py-1 rounded-full text-xs font-medium ${
              typeFilter === t
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            {t.replace('_', ' ')}
          </Link>
        ))}
      </div>

      {documents.length === 0 ? (
        <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
          <p className="text-sm text-gray-400">No documents yet.</p>
          <Link
            href="/documents/upload"
            className="mt-2 inline-block text-sm text-blue-600 hover:text-blue-800"
          >
            Upload your first document →
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {documents.map((doc) => (
            <DocumentCard
              key={doc.id}
              id={doc.id}
              name={doc.name}
              type={doc.type}
              fileUrl={doc.fileUrl}
              uploadedBy={doc.uploadedBy}
              createdAt={doc.createdAt}
            />
          ))}
        </div>
      )}
    </div>
  )
}
