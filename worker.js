// Minimal router for the Enigma static site.
// Everything is served from the assets binding. Rewrites are:
//   "/" -> "/index.html"  (html_handling is "none" so that .html URLs, in particular the
//                          Google Search Console verification file, return 200 directly
//                          instead of a 307 redirect to the extensionless path)
// The extensionless aliases below keep the URLs the old auto-trailing-slash setup exposed.
const ALIASES = {
  "/user-test": "/user-test.html",
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/") {
      url.pathname = "/index.html";
    } else if (ALIASES[url.pathname]) {
      url.pathname = ALIASES[url.pathname];
    }
    return env.ASSETS.fetch(new Request(url.toString(), request));
  },
};
