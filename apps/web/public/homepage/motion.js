(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if (reduced.matches) return;
  const reveal = (element, distance, duration) => {
    if (!reduced.matches) element.animate([{opacity:.55,translate:'0 '+distance+'px'},{opacity:1,translate:'0 0'}],{duration,easing:'cubic-bezier(.2,.7,.2,1)'});
  };
  const title = document.querySelector('h1');
  if (title) reveal(title,18,580);
  const observer = new IntersectionObserver(entries => {
    for (const {target,isIntersecting} of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      reveal(target,12,420);
    }
  },{threshold:.1});
  document.querySelectorAll('.card-3d,h2').forEach(element=>observer.observe(element));
  document.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if(button && !reduced.matches)button.animate([{scale:'.97'},{scale:'1'}],{duration:180});
  });
})();
