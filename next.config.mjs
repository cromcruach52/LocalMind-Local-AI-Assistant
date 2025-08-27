/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },

  // 👇 Ensure Node.js runtime for server-side routes
  experimental: {
    serverComponentsExternalPackages: ["pdf-parse", "mammoth"],
  },

  webpack: (config) => {
    // Prevent bundling of pdf-parse test files that cause ENOENT issues
    config.externals = config.externals || []
    config.externals.push({
      "pdf-parse/test": "commonjs pdf-parse/test",
    })
    return config
  },
}

export default nextConfig
