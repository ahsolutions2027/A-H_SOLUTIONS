/** The release id Next.js writes into every page it serves. A new release has a new id. */
export const releaseOf=(html:string)=>html.match(/\\"b\\":\\"([\w-]{8,40})/)?.[1]??null;
/** The newest release id, as published next to the site's files. Anything that does not look like an id is ignored. */
export const publishedRelease=(text:string)=>/^[\w-]{8,40}$/.test(text.trim())?text.trim():null;
