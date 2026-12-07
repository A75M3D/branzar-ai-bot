/** @type {import('next').NextConfig} */
const isGitHubPages = process.env.GITHUB_PAGES === 'true'
const basePath = isGitHubPages ? '/branzar-ai-bot' : ''

const nextConfig = {
  ...(isGitHubPages ? { output: 'export', basePath, trailingSlash: true } : {}),
  poweredByHeader: false,
  images: { unoptimized: isGitHubPages },
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
}

export default nextConfig
