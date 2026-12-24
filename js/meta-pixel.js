/* Meta Pixel events for Subliminally.
   Set META_PIXEL_ID to the dataset ID created in Events Manager.
   Until then this file is intentionally dormant and sends nothing. */
const META_PIXEL_ID = '2418434965576199';

function initMetaPixel(){
  if (!META_PIXEL_ID || window.__subliminallyMetaPixel) return;
  window.__subliminallyMetaPixel = true;
  !function(f,b,e,v,n,t,s){
    if(f.fbq)return;n=f.fbq=function(){n.callMethod?
    n.callMethod.apply(n,arguments):n.queue.push(arguments)};
    if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
    n.queue=[];t=b.createElement(e);t.async=!0;
    t.src=v;s=b.getElementsByTagName(e)[0];
    s.parentNode.insertBefore(t,s);
  }(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
  fbq('init', META_PIXEL_ID);
  fbq('track', 'PageView');
}
function trackMeta(event, params, eventId){
  initMetaPixel();
  if (!META_PIXEL_ID || typeof fbq !== 'function') return;
  if (eventId) fbq('track', event, params || {}, { eventID: eventId });
  else fbq('track', event, params || {});
}
initMetaPixel();
if (location.hash === '#pricing'){
  trackMeta('ViewContent', { content_name: 'Ritual pricing', content_category: 'subscription' });
}
