#!/bin/bash
# Comprueba que la versión de tienda abre sin internet y sigue viva. No pide anuncios reales
set -e
P=co.domiamil.juego
adb shell cmd connectivity airplane-mode enable
adb install -r para-probar.apk
adb logcat -c; adb shell am start -W -n $P/$P.MainActivity
sleep 20
adb exec-out screencap -p > tienda-foto.png
adb shell pidof $P
adb shell dumpsys window | grep mCurrentFocus | grep $P
if adb logcat -d | grep -E "FATAL EXCEPTION|Uncaught"; then exit 1; fi
echo "tienda: bien"
