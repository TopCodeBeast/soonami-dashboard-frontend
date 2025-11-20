/** @type {import('next').NextConfig} */
const nextConfig = {
  env: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL || 'https://soonami-backend1.worldofmalls.ai',
  },
}

module.exports = nextConfig
