import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { redirect, notFound } from 'next/navigation'
import { DocumentTypeBadge } from '@/components/documents/document-type-badge'
import { deleteDocument } from '@/lib/actions/documents'

export default async function DocumentDetailPage({
  params,
}: {
  params: { documentId: string }
}) {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  const doc = await prisma.document.findFirst({
    where: {
      id: params.documentId,
      companyId: session.user.companyId,
      deletedAt: null,
    },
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
            <div className="mt-1">
              <DocumentTypeBadge type={doc.type} />
            </div>
          </div>
          <div>
            <p className="text-xs text-gray-500">Uploaded</p>
            <p className="text-sm text-gray-900 mt-1">
              {new Date(doc.createdAt).toLocaleDateString()}
            </p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Uploaded by</p>
            <p className="text-sm text-gray-900 mt-1">{doc.uploadedBy}</p>
          </div>
          {doc.employeeId && (
            <div>
              <p className="text-xs text-gray-500">Employee</p>
              <p className="text-sm text-gray-900 mt-1">{doc.employeeId}</p>
            </div>
          )}
        </div>

        <div className="border-t border-gray-100 pt-4">
          <p className="text-xs text-gray-500 mb-1">File reference</p>
          <p className="text-xs text-gray-400 font-mono break-all">{doc.fileUrl}</p>
        </div>
      </div>

      {isAdmin && (
        <form action={deleteDocument}>
          <input type="hidden" name="documentId" value={doc.id} />
          <button
            type="submit"
            className="px-3 py-1.5 text-xs font-medium text-red-600 border border-red-200 rounded-lg hover:bg-red-50"
          >
            Delete Document
          </button>
        </form>
      )}
    </div>
  )
}
