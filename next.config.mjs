/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  async redirects() {
    return [
      {
        source: "/profile/setup",
        destination: "/profile",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;