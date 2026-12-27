// Botón "atrás" de Android: cierra lo que esté abierto, pausa la partida o sale
import { App } from '@capacitor/app';
const $ = i => document.getElementById(i), abierto = i => !$(i).hidden;
App.addListener('backButton', () => {
  for (const [p, b] of [['tareas', 'volver2'], ['garaje', 'volver'], ['diario', 'volver4'], ['modos', 'volver5']]) if (abierto(p)) return $(b).click();
  if (domi.mode === 'play') return $('pbtn').click();
  if (domi.mode === 'pause') return $('resume').click();
  App.minimizeApp();
});
