import type { NextConfig } from 'next';

const cloud =
	process.env.BMARKET_CLOUD_NAME || process.env.CLOUDINARY_CLOUD_NAME;
if (cloud && !/^[a-zA-Z0-9_-]+$/.test(cloud)) {
	throw new Error('Nom de compte Cloudinary invalide');
}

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
		remotePatterns: cloud
			? [
					{
						protocol: 'https',
						hostname: 'res.cloudinary.com',
						port: '',
						pathname: `/${cloud}/image/upload/**`,
						search: '',
					},
				]
			: [],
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
