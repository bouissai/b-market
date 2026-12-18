import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
	output: process.platform === 'win32' ? undefined : 'standalone',
	poweredByHeader: false,
	devIndicators: false,
	images: {
		qualities: [50, 65, 75, 85],
		localPatterns: [
			{ pathname: '/images/**' },
			{ pathname: '/placeholder.svg' },
		],
		remotePatterns: [
			{
				protocol: 'https',
				hostname: 'images.unsplash.com',
				pathname: '/**',
			},
			{
				protocol: 'https',
				hostname: 'res.cloudinary.com',
				pathname: '/*/image/upload/**',
			},
		],
		maximumRedirects: 0,
	},
	async redirects() {
		return [
			{
				source: '/:path*',
				has: [{ type: 'host', value: 'www\\.bmarket\\.fr' }],
				destination: 'https://bmarket.fr/:path*',
				permanent: true,
			},
		];
	},
	async headers() {
		return [
			{
				source: '/:path*',
				headers: [
					{ key: 'X-Content-Type-Options', value: 'nosniff' },
					{ key: 'X-Frame-Options', value: 'DENY' },
					{ key: 'Referrer-Policy', value: 'no-referrer' },
					{
						key: 'Permissions-Policy',
						value: 'camera=(), microphone=(), geolocation=(), payment=()',
					},
					{ key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
					{ key: 'Strict-Transport-Security', value: 'max-age=31536000' },
				],
			},
		];
	},
};

export default nextConfig;
