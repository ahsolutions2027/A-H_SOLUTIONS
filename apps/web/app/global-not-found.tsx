export const metadata={title:'Page not found · A&H Solutions',robots:{index:false,follow:false}};

export default function GlobalNotFound(){
  return <html lang="en"><head>
    <meta charSet="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1"/>
    <link rel="stylesheet" href="/homepage/home.css"/><link rel="stylesheet" href="/fx/motion.css"/>
    <link rel="icon" type="image/png" sizes="32x32" href="/brand/favicon-32.png"/>
  </head><body className="font-body text-body-md text-light-on-surface antialiased" style={{background:'#fff',color:'#0E2235',margin:0}}>
    <main className="max-w-7xl mx-auto px-6 py-16" style={{minHeight:'100dvh',display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',textAlign:'center',gap:'1.25rem'}}>
      <a href="/"><img src="/brand/logo-lockup.webp" alt="A and H Solutions" width="150" height="80" style={{height:80,width:'auto'}}/></a>
      <span className="font-mono text-label-sm uppercase text-light-secondary">Error 404</span>
      <h1 className="font-display text-display-lg-mobile lg:text-headline-lg text-light-primary">This page isn&apos;t available</h1>
      <p className="text-body-md text-light-on-surface-variant" style={{maxWidth:'30rem'}}>The address may have changed or the page may have closed. Head back to the homepage, or contact our Srinagar office and we will point you the right way.</p>
      <div style={{display:'flex',flexWrap:'wrap',gap:'.75rem',justifyContent:'center'}}>
        <a href="/" className="rounded-full bg-light-secondary-container text-light-on-secondary-container px-7 py-3 text-label-lg font-bold">Back to homepage</a>
        <a href="/contact" className="rounded-full border border-light-primary px-7 py-3 text-label-lg font-bold text-light-primary">Contact us</a>
      </div>
    </main>
  </body></html>;
}
