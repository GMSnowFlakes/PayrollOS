export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <img src="/logo.png" alt="PayrollOS" className="h-16 w-16 rounded-2xl shadow-sm mx-auto mb-3" />
          <h1 className="text-2xl font-bold text-slate-900">PayrollOS</h1>
          <p className="text-slate-500 text-sm mt-1">Modern payroll for teams worldwide</p>
        </div>
        {children}
        <p className="text-center text-xs text-slate-400 mt-8">CRAMS Creative · www.cramscreative.com</p>
      </div>
    </div>
  )
}
