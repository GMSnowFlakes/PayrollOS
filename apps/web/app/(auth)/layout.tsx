export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-slate-900">PayrollOS Global</h1>
          <p className="text-slate-500 text-sm mt-1">Modern payroll for teams worldwide</p>
        </div>
        {children}
      </div>
    </div>
  )
}
