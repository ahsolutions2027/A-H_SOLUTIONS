// The designed pages live in site-src/ and are served through /api/site/* so their text can be edited from the admin panel.
const pages={'':'home',services:'services',projects:'projects',about:'about',careers:'careers',contact:'contact',legal:'legal'};

export default {
  poweredByHeader:false,
  output:'standalone',
  experimental:{externalDir:true,cpus:1,globalNotFound:true},
  async redirects(){
    return [
      {source:'/services/recruitment',destination:'/services',permanent:false},
      {source:'/quote',destination:'/contact',permanent:false},
      {source:'/privacy',destination:'/legal',permanent:false},
      {source:'/terms',destination:'/legal?tab=terms',permanent:false},
      {source:'/candidate-data',destination:'/legal',permanent:false}
    ];
  },
  async rewrites(){
    return {
      beforeFiles:[
        ...Object.entries(pages).map(([path,id])=>({source:'/'+path,destination:'/api/site/'+id})),
        {source:'/careers/:slug((?!received$)[a-z0-9-]+)',destination:'/api/site/role/:slug'},
        {source:'/services/:slug([a-z0-9-]+)',destination:'/api/site/service/:slug'},
        {source:'/projects/:slug([a-z0-9-]+)',destination:'/api/site/project/:slug'}
      ],
      afterFiles:[],
      fallback:[]
    };
  },
  async headers(){
    const security=[
      {key:'X-Content-Type-Options',value:'nosniff'},
      {key:'Referrer-Policy',value:'strict-origin-when-cross-origin'},
      {key:'Permissions-Policy',value:'camera=(), microphone=(), geolocation=()'},
      {key:'X-Frame-Options',value:'SAMEORIGIN'},
      {key:'Strict-Transport-Security',value:'max-age=31536000; includeSubDomains'},
      {key:'Content-Security-Policy',value:"frame-ancestors 'self'; base-uri 'self'; object-src 'none'"}
    ];
    return [
      {source:'/:path*',headers:security},
      // The internal page routes behind the public addresses must never be indexed as duplicates.
      {source:'/api/:path*',headers:[{key:'X-Robots-Tag',value:'noindex, nofollow'}]},
      ...(process.env.NODE_ENV==='production'?[
        {source:'/fx/:path*',headers:[{key:'Cache-Control',value:'public, max-age=31536000, immutable'}]},
        {source:'/homepage/:path*',headers:[{key:'Cache-Control',value:'public, max-age=31536000, immutable'}]}
      ]:[])
    ];
  }
};
