// Lo que la app le agrega al juego: botón "atrás" de Android y anuncios con premio
import { App } from '@capacitor/app';
import { Share } from '@capacitor/share';
import { AdMob, RewardAdPluginEvents as Ev } from '@capacitor-community/admob';
const $ = i => document.getElementById(i), abierto = i => !$(i).hidden;
App.addListener('backButton', () => {
  for (const [p, b] of [['tareas', 'volver2'], ['garaje', 'volver'], ['diario', 'volver4'], ['modos', 'volver5'], ['oferta', 'noRevivir']]) if (abierto(p)) return $(b).click();
  if (domi.mode === 'play') return $('pbtn').click();
  if (domi.mode === 'pause') return $('resume').click();
  App.minimizeApp();
});

window.DomiCompartir = t => Share.share({ text: t, dialogTitle: 'Retar a un amigo' });

/* Anuncios: siempre los decide el jugador. Sin internet no hay ninguno cargado y el juego no los ofrece */
const PREMIADO = __PREMIADO__, PRUEBA = __PRUEBA__;
let cargado = false, cargando = false, iniciado = false, espera = 0, reloj = 0;
async function cargar() {
  if (cargado || cargando || !navigator.onLine) return; cargando = true;
  try {
    if (!iniciado) {
      let c = await AdMob.requestConsentInfo(); if (c.isConsentFormAvailable && c.status === 'REQUIRED') c = await AdMob.showConsentForm();
      if (c.privacyOptionsRequirementStatus === 'REQUIRED' && !$('privAds')) { const b = document.createElement('button'); b.id = 'privAds'; b.className = 'alt'; b.textContent = 'Privacidad de anuncios'; b.onclick = () => AdMob.showPrivacyOptionsForm().catch(() => {}); $('mute').after(b); }
      if (c.canRequestAds === false) { cargando = false; return; }
      await AdMob.initialize({ maxAdContentRating: 'General', initializeForTesting: PRUEBA }); iniciado = true;
    }
    await AdMob.prepareRewardVideoAd({ adId: PREMIADO, isTesting: PRUEBA }); cargado = true; espera = 0; window.DomiAnuncios.cambio?.();
  } catch { espera = Math.min(300, espera ? espera * 2 : 20); clearTimeout(reloj); reloj = setTimeout(cargar, espera * 1000); }
  cargando = false;
}
window.DomiAnuncios = {
  get listo() { return cargado && navigator.onLine; },
  ver: () => new Promise(async fin => {           // true solo si vio el anuncio completo
    let gano = false; const oye = []; cargado = false;
    const cierra = () => { oye.forEach(q => q.remove()); fin(gano); cargar(); };
    oye.push(await AdMob.addListener(Ev.Rewarded, () => { gano = true; }), await AdMob.addListener(Ev.Dismissed, cierra), await AdMob.addListener(Ev.FailedToShow, cierra));
    AdMob.showRewardVideoAd().catch(() => {});
  })
};
addEventListener('online', () => { espera = 0; cargar(); }); setTimeout(cargar, 2500);
