/*
 * Google Analytics loader with a simple opt-out (no cookie banner).
 * Analytics is used only for site statistics, so it runs by default
 * under the UK statistical-purposes exemption. Visitors can switch it
 * off (and back on) with the "Turn off analytics" link in the footer;
 * the choice is remembered in this browser.
 */
(function () {
  var GA_ID = 'G-YQE4RECHMX'; // PT Licensing GA4 Measurement ID
  var KEY = 'pt-cookie-consent'; // kept from the old banner so earlier "Reject" choices still apply

  function isOptedOut() {
    try { return localStorage.getItem(KEY) === 'denied'; } catch (e) { return false; }
  }

  function setOptedOut(out) {
    try {
      if (out) localStorage.setItem(KEY, 'denied');
      else localStorage.removeItem(KEY);
    } catch (e) { /* storage blocked: nothing to remember */ }
  }

  function loadAnalytics() {
    if (window.__ptAnalyticsLoaded) return;
    window.__ptAnalyticsLoaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', GA_ID);
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
    document.head.appendChild(s);
  }

  function clearAnalyticsCookies() {
    document.cookie.split(';').forEach(function (c) {
      var name = c.split('=')[0].trim();
      if (name.indexOf('_ga') === 0) {
        var domains = [location.hostname, '.' + location.hostname.replace(/^www\./, '')];
        domains.forEach(function (d) {
          document.cookie = name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; domain=' + d;
        });
        document.cookie = name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
      }
    });
  }

  function updateLinks() {
    var label = isOptedOut() ? 'Turn analytics back on' : 'Turn off analytics';
    var links = document.querySelectorAll('[data-analytics-toggle]');
    Array.prototype.forEach.call(links, function (link) { link.textContent = label; });
  }

  function init() {
    // Only count visits on the real site, not previews or local copies.
    var live = /(^|\.)ptlicensing\.co\.uk$/.test(location.hostname);
    if (live && !isOptedOut()) loadAnalytics();
    updateLinks();

    var links = document.querySelectorAll('[data-analytics-toggle]');
    Array.prototype.forEach.call(links, function (link) {
      link.addEventListener('click', function (e) {
        e.preventDefault();
        if (isOptedOut()) {
          setOptedOut(false);
          loadAnalytics();
          updateLinks();
        } else {
          setOptedOut(true);
          clearAnalyticsCookies();
          // Reload so the already-running Google script stops.
          if (window.__ptAnalyticsLoaded) location.reload();
          else updateLinks();
        }
      });
    });
  }


  // ---- Enquiry tracking (GA4 events; mark them as key events in GA) ----
  function track(name, params) {
    if (window.gtag && !isOptedOut()) window.gtag('event', name, params || {});
  }

  function initTracking() {
    document.addEventListener('click', function (e) {
      var a = e.target.closest ? e.target.closest('a[href]') : null;
      if (!a) return;
      var href = a.getAttribute('href') || '';
      var where = { link_location: a.closest('header') ? 'header' : a.closest('footer') ? 'footer' : 'page', page_path: location.pathname };
      if (href.indexOf('tel:') === 0) track('phone_click', where);
      else if (href.indexOf('mailto:') === 0) track('email_click', where);
      else if (href.indexOf('wa.me') !== -1) track('whatsapp_click', where);
    });

    // Send the contact form in the background so we can show our own
    // thank-you page and record the enquiry. Falls back to a normal post.
    var form = document.querySelector('form[data-enquiry-form]');
    if (form && window.fetch && window.FormData) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var btn = form.querySelector('button[type=submit]');
        if (btn) { btn.disabled = true; btn.textContent = 'Sending\u2026'; }
        var err = form.querySelector('.form-error');
        fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
          .then(function (r) {
            if (!r.ok) throw new Error('send failed');
            var type = (form.querySelector('[name="licence-type"]') || {}).value || 'not-given';
            track('generate_lead', { form_name: 'contact', licence_type: type });
            setTimeout(function () { location.href = 'thank-you.html'; }, 300);
          })
          .catch(function () {
            if (err) err.hidden = false;
            if (btn) { btn.disabled = false; btn.textContent = 'Send message'; }
          });
      });
    }
  }

  function start() { init(); initTracking(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
