#!/bin/bash
# Comprueba que la versión de tienda abre sin internet y sigue viva. No pide anuncios reales
set -e
P=co.domiamil.juego
adb shell cmd connectivity airplane-mode enable
adb install -r para-probar.apk
adb logcat -c; adb shell am start -W -n $P/$P.MainActivity
sleep 20
frente() { adb shell dumpsys window | grep mCurrentFocus; }
echo "al frente: $(frente)"
if frente | grep -q Immersive; then      # aviso de pantalla completa de Android: se cierra con su botón
  adb shell uiautomator dump /sdcard/v.xml >/dev/null
  read -r X1 Y1 X2 Y2 <<< "$(adb shell cat /sdcard/v.xml | grep -oE 'class="android.widget.Button"[^>]*bounds="[^"]*"' | head -1 | grep -oE '[0-9]+' | tail -4 | tr '\n' ' ')"
  adb shell input tap $(((X1 + X2) / 2)) $(((Y1 + Y2) / 2)); sleep 3; echo "al frente: $(frente)"
fi
adb exec-out screencap -p > tienda-foto.png
adb shell pidof $P
frente | grep -q "$P/"
if adb logcat -d | grep -E "FATAL EXCEPTION|Uncaught"; then exit 1; fi
echo "tienda: bien"
