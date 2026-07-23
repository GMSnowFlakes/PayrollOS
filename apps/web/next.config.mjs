/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['@payrollos/db', '@payrollos/compliance-interface'],
  experimental: {
    serverComponentsExternalPackages: ['@prisma/client'],
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
}

export default nextConfig
