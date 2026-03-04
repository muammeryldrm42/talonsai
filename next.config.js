/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'image.pollinations.ai', pathname: '/prompt/**' },
    ],
  },
}
module.exports = nextConfig
