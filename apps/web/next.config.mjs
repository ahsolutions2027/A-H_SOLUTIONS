export default {poweredByHeader:false,output:"standalone",experimental:{externalDir:true,cpus:1},async redirects(){return [
  {source:'/services/recruitment',destination:'/services',permanent:false},
  ...(process.env.INTAKE_ENABLED==='1'?[]:[{source:'/quote',destination:'/contact',permanent:false}])
]},async rewrites(){return {beforeFiles:['','services','projects','about','careers','contact','legal'].map(page=>({source:'/'+page,destination:'/'+(page||'index')+'.html'})),afterFiles:[],fallback:[]}},async headers(){return [{source:'/:path*',headers:[{key:'X-Content-Type-Options',value:'nosniff'},{key:'Referrer-Policy',value:'strict-origin-when-cross-origin'},{key:'Permissions-Policy',value:'camera=(), microphone=(), geolocation=()'},{key:'X-Frame-Options',value:'DENY'}]}]}};
