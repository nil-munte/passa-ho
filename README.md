# Passa-ho

Passa una contrasenya, un enllaç o un text entre l'ordinador i el mòbil amb un codi QR, sense enviar-te correus.

**Web:** <https://nil-munte.github.io/passa-ho/>

1. Escriu o enganxa el text.
2. Escaneja el QR amb la càmera del mòbil.
3. Prem *Copia*.

De mòbil a mòbil va igual.

**Del mòbil a l'ordinador:** obre la web a tots dos llocs, escriu el text al mòbil i, a l'ordinador, prem *llegeix el QR amb la càmera* i ensenya-hi el QR. Cal una càmera web.

## Què passa amb el text

- Va dins del QR, a la part de l'adreça de després de `#`, que el navegador no envia al servidor. El mòbil el treu de l'adreça així que l'obre.
- La pàgina no pot enviar res: la política de seguretat (CSP) ho bloqueja. No hi ha galetes, estadístiques ni compte.
- El text i el QR s'esborren sols al cap de 2 minuts.
- El QR no va xifrat: qui el vegi o el fotografiï pot llegir el text.

Hi caben uns 700 caràcters (els accents en compten dos).

## Codi

HTML, CSS i JavaScript, sense compilació. Per provar-ho: `python -m http.server 8123`. El QR porta sempre a la web publicada.

`qr.js` és [QRCode for JavaScript](http://www.d-project.com/), de Kazuhiko Arase (MIT), i `jsQR.js` és [jsQR 1.4.0](https://github.com/cozmo/jsQR) ([Apache 2.0](jsQR.LICENSE)). La resta és MIT: [LICENSE](LICENSE).
