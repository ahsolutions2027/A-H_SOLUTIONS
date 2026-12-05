'use client';
export default function ErrorBoundary({reset}:{reset:()=>void}){
 return <section role="alert"><h1>This page could not load.</h1><p>Please try again. For an inquiry, you can also call the office.</p><button className="pill" onClick={reset}>Try again</button></section>;
}
