import type { NextConfig } from "next";
const config: NextConfig = {
  trailingSlash: true,
  images: { unoptimized: true },
  poweredByHeader: false,
  reactStrictMode: true,
  devIndicators: false,
  async headers(){
    const privateHeaders=[
      {key:'X-Robots-Tag',value:'noindex, nofollow, noarchive'},
      {key:'X-Frame-Options',value:'DENY'},
      {key:'Cache-Control',value:'private, no-store, max-age=0'},
    ];
    return [
      {source:'/:path*',headers:[{key:'X-Content-Type-Options',value:'nosniff'},{key:'Referrer-Policy',value:'strict-origin-when-cross-origin'},{key:'Permissions-Policy',value:'camera=(), microphone=(), geolocation=()'}]},
      {source:'/admin/:path*',headers:privateHeaders},
      {source:'/clientes/:path*',headers:privateHeaders},
      {source:'/partners/:path*',headers:privateHeaders},
      {source:'/api/partners/:path*',headers:privateHeaders},
      {source:'/r/:path*',headers:privateHeaders},
      {source:'/api/admin/:path*',headers:privateHeaders},
      {source:'/api/clientes/:path*',headers:privateHeaders},
      // Prevent search engines indexing a Vercel preview, regardless of path.
      ...(process.env.VERCEL_ENV==='preview'?[{source:'/:path*',headers:[{key:'X-Robots-Tag',value:'noindex, nofollow'}]}]:[]),
    ];
  },
};
export default config;
