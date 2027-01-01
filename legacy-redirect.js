// Only the original workers.dev host uses this entry point. Pages serves dist/.
export default {
  fetch(request) {
    const target = new URL(request.url);
    target.protocol = 'https:';
    target.hostname = 'rajgandhi-portfolio.pages.dev';
    target.port = '';
    return Response.redirect(target.href, 301);
  },
};
