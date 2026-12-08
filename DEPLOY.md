# Paano i-host ang Vyntro sa Vercel

Ang Vyntro ay static na website (PWA). Kailangan ng host na may **HTTPS** para ma-install ito sa phone at gumana ang offline. Ang Vercel ay may HTTPS na agad.

## Hakbang (gamit ang GitHub)

1. I-upload ang project sa GitHub (tingnan ang laman ng folder sa README).
2. Pumunta sa https://vercel.com at mag-sign up gamit ang GitHub account.
3. Pindutin ang **Add New > Project**, tapos piliin ang `vyntro` repository (Import).
4. Ang mga setting ay awtomatikong makukuha mula sa `vercel.json`:
   - Framework: Vite
   - Build command: `npm run build`
   - Output directory: `dist`
5. Pindutin ang **Deploy**. Pagkatapos ng ilang minuto, may link ka na (`https://vyntro.vercel.app` o katulad).

Bawat push sa GitHub ay awtomatikong magba-build at mag-aupdate ng site.

## Tungkol sa `vercel.json`

- **rewrites:** ibinabalik sa `index.html` ang lahat ng link para gumana ang pag-refresh sa loob ng app (halimbawa `/settings`). Kung wala ito, magiging 404.
- **headers:** laging bago ang `index.html`, `sw.js` at `manifest.webmanifest` para dumating ang mga update; ang mga file sa `assets/` ay naka-cache nang matagal.

## Checklist pagkatapos mag-host

- [ ] Bubukas ang link sa phone at lumalabas ang splash at onboarding.
- [ ] Mag-refresh sa loob ng Settings: dapat hindi mag-404.
- [ ] Android (Chrome): lumalabas ang "Install app"; may tamang icon sa home screen.
- [ ] iPhone (Safari): Share > Add to Home Screen; may tamang icon.
- [ ] Naka-airplane mode: bubukas pa rin ang app pagkatapos ma-install.
- [ ] Subukan ang Backup at Restore sa tunay na phone.
- [ ] Subukan ang Export (CSV at Print) sa tunay na phone.

## Tungkol sa mga update

Kapag nag-deploy ka ng bagong bersyon, kukunin ito ng app sa susunod na bukas ng user (maaaring kailangang isara at buksan ulit nang isang beses). Hindi nawawala ang data nila dahil nasa phone mismo ito.

## Ibang host

Gumagana rin ang Netlify at Cloudflare Pages (Build command `npm run build`, Output `dist`), pero kakailanganin nila ng sarili nilang redirect file para sa pag-refresh.
