/* BridgePoint Global Health — shared site script
   1. Forwards old Canva addresses (bridgepointglobalhealth.com/#page-9 etc.) to the new pages.
   2. Cookie consent: Google Analytics 4 loads only after a visitor accepts, as the Privacy Policy says.
      Put your GA4 Measurement ID below (Google Analytics > Admin > Data streams). Until then nothing loads. */
{
  const GA_ID = 'G-24HLKFSDL6';

  // 1. Old Canva page addresses
  const legacy = {
    'page-0': 'index.html', 'page-1': 'podcast.html', 'page-2': 'fiji.html', 'page-3': 'new-zealand.html',
    'page-4': 'australia.html', 'page-5': 'intelligence-insights.html',
    'page-6': 'research-brief-001.html#part-1', 'page-7': 'research-brief-001.html#part-2', 'page-8': 'research-brief-001.html#part-3',
    'page-9': 'wavu-learning.html', 'page-a': 'connect.html', 'page-b': 'privacy-policy.html', 'page-c': 'foundations.html'
  };
  const h = location.hash.replace('#', '');
  if (legacy[h]) {
    const here = location.pathname.split('/').pop() || 'index.html';
    if (here === 'index.html' || here === '') location.replace(legacy[h]);
  }

  // 2. Consent and analytics
  const KEY = 'bp-analytics-consent';
  const read = () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } };
  const save = (v) => { try { localStorage.setItem(KEY, v); } catch (e) {} };
  const configured = /^G-[A-Z0-9]{6,}$/.test(GA_ID) && GA_ID !== 'G-XXXXXXXXXX';

  function loadGA() {
    if (!configured || window.__bpGA) return;
    window.__bpGA = true;
    const s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', GA_ID, { anonymize_ip: true });
  }

  const banner = document.getElementById('consent');
  const choice = read();
  if (choice === 'yes') loadGA();
  if (banner && configured && !choice) {
    banner.hidden = false;
    banner.querySelector('[data-accept]').addEventListener('click', () => { save('yes'); banner.hidden = true; loadGA(); });
    banner.querySelector('[data-decline]').addEventListener('click', () => { save('no'); banner.hidden = true; });
  }
}

/* Close the drop-down menu when someone clicks elsewhere or presses Escape */
{
  const menu = document.querySelector('.site-head details.menu');
  if (menu) {
    document.addEventListener('click', (e) => { if (menu.open && !menu.contains(e.target)) menu.open = false; });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.open) { menu.open = false; menu.querySelector('summary').focus(); } });
  }
}
