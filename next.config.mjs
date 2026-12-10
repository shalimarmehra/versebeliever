/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  allowedDevOrigins: ["192.168.1.7"],
  experimental: {
    optimizePackageImports: ["lucide-react"],
  },
};
export default nextConfig;
