// Google Analytics 4. Only on the live site, so staging and local previews don't pollute the numbers.
(function () {
  var ID = "G-ZDV9LRYCR4";
  if (!/^(www\.)?daliah\.ba$/.test(location.hostname)) return;
  if (navigator.doNotTrack === "1") return;
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = gtag;
  gtag("js", new Date());
  gtag("config", ID, { anonymize_ip: true });
  var s = document.createElement("script");
  s.async = true; s.src = "https://www.googletagmanager.com/gtag/js?id=" + ID;
  document.head.appendChild(s);
})();
