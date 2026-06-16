import Link from 'next/link'
import { DocumentTypeBadge } from './document-type-badge'

interface DocumentCardProps {
  id: string
  name: string
  type: string
  fileUrl: string
  uploadedBy: string
  createdAt: Date | string
}

const FILE_ICONS: Record<string, string> = {
  pdf: '📄',
  doc: '📝',
  docx: '📝',
  xls: '📊',
  xlsx: '📊',
  png: '🖼️',
  jpg: '🖼️',
  jpeg: '🖼️',
}

function getExtIcon(fileUrl: string): string {
  const ext = fileUrl.split('.').pop()?.toLowerCase() ?? ''
  return FILE_ICONS[ext] ?? '📁'
}

export function DocumentCard({ id, name, type, fileUrl, uploadedBy, createdAt }: DocumentCardProps) {
  const icon = getExtIcon(fileUrl)
  return (
    <Link
      href={`/documents/${id}`}
      className="bg-white rounded-lg border border-gray-200 p-4 hover:shadow-md transition-shadow flex items-start gap-3"
    >
      <span className="text-2xl shrink-0">{icon}</span>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-gray-900 truncate">{name}</p>
        <div className="flex items-center gap-2 mt-1">
          <DocumentTypeBadge type={type} />
        </div>
        <p className="text-xs text-gray-400 mt-1">
          {new Date(createdAt).toLocaleDateString()} · {uploadedBy}
        </p>
      </div>
    </Link>
  )
}
