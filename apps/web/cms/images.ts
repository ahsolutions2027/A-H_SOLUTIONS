/** Optimised delivery URL for an image value: a Cloudinary public id, a full URL, or a path on this site. */
export function imageUrl(value:string,cloud:string|undefined,width=1400){
  if(!value)return '';
  if(/^https?:\/\//.test(value)||value.startsWith('/'))return value;
  if(!cloud)return '';
  return `https://res.cloudinary.com/${encodeURIComponent(cloud)}/image/upload/f_auto,q_auto,c_limit,w_${width}/${value.split('/').map(encodeURIComponent).join('/')}`;
}
