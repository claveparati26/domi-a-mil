// Ícono, pantalla de inicio e imágenes de la tienda, hechos con el mismo dibujo del juego. Uso: node dibujos.cjs (después de construir)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const html = fs.readFileSync('www/index.html', 'utf8'), hero = html.match(/<svg id="hero"[\s\S]*?<\/svg>/)[0].replace(/<g fill="#fff8e7" opacity="\.7">[\s\S]*?<\/g>/, '').replace(/<ellipse[^>]*\/>/, '');
const letra = 'data:font/woff2;base64,' + fs.readFileSync('www/lilita-one-latin-400-normal.woff2').toString('base64');
const fondo = 'radial-gradient(circle at 50% 56%,#ffe59a 0 38%,#0000 38.4%),linear-gradient(#ff6f61,#ffc070)', res = 'android/app/src/main/res/mipmap-';
const pag = (w, h, css, cuerpo) => `<style>@font-face{font-family:L;src:url(${letra})}*{margin:0;box-sizing:border-box}body{width:${w}px;height:${h}px;overflow:hidden;position:relative;${css}}svg{position:absolute}h1{font:400 118px/.95 L;color:#fff8e7;text-shadow:0 7px 0 #2b1640;position:absolute}p{font:400 34px/1.15 L;color:#2b1640;position:absolute}</style>${cuerpo}`;
const moto = (w, x, y) => hero.replace('<svg id="hero"', `<svg style="width:${w}px;height:${w * .75}px;left:${x}px;top:${y}px"`);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const foto = async (w, h, css, cuerpo, f, transp) => { const p = await b.newPage({ viewport: { width: w, height: h } }); await p.setContent(pag(w, h, css, cuerpo)); await p.evaluate(() => document.fonts.ready); fs.mkdirSync(path.dirname(f), { recursive: true }); await p.screenshot({ path: f, omitBackground: transp }); await p.close(); };
  for (const [d, k] of [['mdpi', 1], ['hdpi', 1.5], ['xhdpi', 2], ['xxhdpi', 3], ['xxxhdpi', 4]]) {
    const t = 108 * k, l = 48 * k;
    await foto(t, t, 'background:transparent', moto(t * .6, t * .2, t * .26), `${res}${d}/ic_launcher_foreground.png`, true); await foto(t, t, 'background:' + fondo, '', `${res}${d}/ic_launcher_background.png`);
    for (const [n, r] of [['ic_launcher', '22%'], ['ic_launcher_round', '50%']]) await foto(l, l, 'background:transparent', `<div style="position:absolute;inset:0;border-radius:${r};overflow:hidden;background:${fondo}">${moto(l * .84, l * .08, l * .17)}</div>`, `${res}${d}/${n}.png`, true);
  }
  await foto(512, 512, 'background:' + fondo, moto(440, 36, 84), 'tienda/icono-512.png');
  await foto(1024, 500, 'background:radial-gradient(circle at 73% 60%,#ffe59a 0 230px,#0000 231px),linear-gradient(#ff6f61,#ffc070)', `<div style="position:absolute;left:0;right:0;bottom:0;height:74px;background:#4a4458;border-top:12px solid #f0d3a0"></div>${moto(500, 500, 82)}<h1 style="left:52px;top:104px;width:480px">Domi a mil</h1>`, 'tienda/portada-1024x500.png');
  await Promise.all([[0, 2500, 'dia', 0], [2, 9000, 'casco', 0], [0, 15000, 'lluvia', 1], [0, 27000, 'noche', 2], [3, 4000, 'dron', 0], [-1, 0, 'garaje', 0]].map(async ([cam, dist, n, zona], i) => {
    const c = await b.newContext({ viewport: { width: 432, height: 768 }, deviceScaleFactor: 2.5 }), p = await c.newPage(); await p.addInitScript(() => { localStorage.setItem('domi-guia', '1'); localStorage.setItem('domi-giro', '1'); localStorage.setItem('domi-vio-camara', '1'); localStorage.setItem('domi-ahorro', '185000'); localStorage.setItem('domi-graficos', 'altos'); });
    await p.goto('file://' + path.resolve('www/index.html')); await p.waitForFunction(() => domi.T3);
    if (cam < 0) { await p.click('#gar1'); } else await p.evaluate(([cam, dist, zona]) => { domi.go(); dispatchEvent(new Event('blur')); domi.camara(cam); const g = domi.g; g.dist = dist; g.zona = zona; for (let i = 0; i < 95; i++) { g.inv = 9; domi.update(1 / 60); } g.inv = 0; g.fx = []; g.vidas = 3; g.t = 47; g.plata = 38500; for (let i = 0; i < 10; i++) domi.render(1 / 8, 1 / 4); document.getElementById('pause').hidden = true; document.getElementById('money').textContent = '$38.500 ×3'; document.getElementById('secs').textContent = '47'; document.getElementById('bar').style.transform = 'scaleX(.78)'; document.getElementById('ntext').textContent = (g.side ? 'Entrega a la derecha, ' : 'Entrega a la izquierda, ') + '180 m'; document.getElementById('next').classList.toggle('right', g.side === 3); document.getElementById('lives').innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 21C-4 10 5-1 12 6c7-7 16 4 0 15z" fill="#ff4d5e"/></svg>'.repeat(3); }, [cam, dist, zona]);
    await p.waitForTimeout(400); await p.screenshot({ path: `tienda/captura-${i + 1}-${n}.png` }); await c.close();
  })); await b.close(); console.log('Dibujos listos');
})();
