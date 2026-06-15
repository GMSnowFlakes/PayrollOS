import 'next-auth'

declare module 'next-auth' {
  interface User {
    role: string
    companyId: string | null
    resellerId: string | null
  }
  interface Session {
    user: User & {
      id: string
      role: string
      companyId: string | null
      resellerId: string | null
    }
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    role: string
    companyId: string | null
    resellerId: string | null
  }
}
