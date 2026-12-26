/**
 * @file Tiny inline script that decides, before first paint, whether the opening animation plays.
 *
 * Runs in <head> before the body is parsed, so the opening animation's overlay is up before
 * anything paints. It plays on the homepage only, once per browser tab (sessionStorage), never with
 * reduced motion, and never in automated browsers unless the URL asks for it with `?intro=1`.
 * Kept outside the client component so the server layout receives the string itself.
 *
 * What the script does, step by step: leave unless on "/" and motion is allowed; allow a forced
 * run with `?intro=1`; otherwise skip for test browsers (navigator.webdriver) or when this tab
 * already saw it; then remember the visit and add the `intro` class to <html>. Any error (for
 * example blocked storage) is swallowed so the page still loads without the intro.
 */
export const INTRO_BOOT_SCRIPT = `(function(){try{var d=document.documentElement,l=location;
if(l.pathname!=="/"||matchMedia("(prefers-reduced-motion: reduce)").matches)return;
var forced=/[?&]intro=1(&|$)/.test(l.search);
if(!forced&&(navigator.webdriver||sessionStorage.getItem("aidis-intro")))return;
sessionStorage.setItem("aidis-intro","1");d.classList.add("intro");}catch(e){}})();`;
