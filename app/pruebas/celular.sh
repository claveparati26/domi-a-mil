#!/bin/bash
# Instala la app en el celular virtual, sin internet, y comprueba que abre, juega y responde al botón atrás
set -e
P=co.domiamil.juego.prueba
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
adb shell cmd connectivity airplane-mode enable
adb logcat -c; adb shell am start -W -n $P/co.domiamil.juego.MainActivity
sleep 15
adb forward tcp:9222 localabstract:webview_devtools_remote_$(adb shell pidof $P | tr -d '\r')
node pruebas/celular.mjs || { adb exec-out screencap -p > fallo.png; adb logcat -d | grep -iE "capacitor|chromium|AndroidRuntime" | tail -40; exit 1; }
