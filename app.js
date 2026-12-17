"use strict";
// El text viatja a la part de l'adreça que hi ha després de «#»: el navegador no l'envia mai al servidor.
const SITE = "https://nil-munte.github.io/passa-ho/";
const MAX_BYTES = 700; // amb més, els quadrets són massa petits per a moltes càmeres
const HIDE_MS = 2 * 60 * 1000;
const $ = (id) => document.getElementById(id);
let timer, stream, scanTimer;

function pack(bytes) {
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function unpack(code) {
  const raw = atob(code.replace(/-/g, "+").replace(/_/g, "/"));
  return new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(raw, (c) => c.charCodeAt(0)));
}

// Dibuixa una quadrícula: val igual per al QR i per al nom de la portada.
function drawGrid(n, isDark, label) {
  let path = "";
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (isDark(y, x)) path += `M${x} ${y}h1v1h-1z`;
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", `0 0 ${n} ${n}`);
  svg.setAttribute("shape-rendering", "crispEdges");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", label);
  const p = document.createElementNS(ns, "path");
  p.setAttribute("d", path);
  svg.append(p);
  $("code").replaceChildren(svg);
}
function drawQr(content) {
  // Correcció M (0) si és curt; L (1) si és llarg, perquè els quadrets surtin més grans.
  const qr = new QRCode(-1, content.length > 300 ? 1 : 0);
  qr.addData(content);
  qr.make();
  drawGrid(qr.getModuleCount(), (y, x) => qr.isDark(y, x), "Codi QR amb el text");
  $("code").className = "code ready";
}
const NAME = [
  "XXXXXXX...........XXXXXXX",
  "X.....X...........X.....X",
  "X.XXX.X...........X.XXX.X",
  "X.XXX.X...........X.XXX.X",
  "X.XXX.X...........X.XXX.X",
  "X.....X...........X.....X",
  "XXXXXXX...........XXXXXXX",
  ".........................",
  ".........................",
  "...XXX.XXX.XXX.XXX.XXX...",
  "...X.X.X.X.X...X...X.X...",
  "...XXX.XXX.XXX.XXX.XXX...",
  "...X...X.X...X...X.X.X...",
  "...X...X.X.XXX.XXX.X.X...",
  ".........................",
  "...........X.X.XXX.......",
  "...........X.X.X.X.......",
  "........XX.XXX.X.X.......",
  "XXXXXXX....X.X.X.X.......",
  "X.....X....X.X.XXX.......",
  "X.XXX.X..................",
  "X.XXX.X..................",
  "X.XXX.X..................",
  "X.....X..................",
  "XXXXXXX..................",
];
function drawName() {
  drawGrid(NAME.length, (y, x) => NAME[y][x] === "X", "Passa-ho");
  $("code").className = "code";
}
function noQr(message) {
  const p = document.createElement("p");
  p.textContent = message;
  $("code").className = "code";
  $("code").replaceChildren(p);
}

function update() {
  clearTimeout(timer);
  const text = $("text").value;
  const bytes = new TextEncoder().encode(text);
  $("clear").hidden = !text;
  $("note").textContent = "";
  if (!text) return drawName();
  if (bytes.length > MAX_BYTES) return noQr(`És massa llarg per a un QR. Escurça'l una mica.`);
  drawQr(`${SITE}#${pack(bytes)}`);
  timer = setTimeout(() => {
    $("text").value = "";
    update();
    $("note").textContent = "Han passat 2 minuts: s'ha esborrat el text.";
  }, HIDE_MS);
}

function showSend() {
  $("got").textContent = "";
  $("open").removeAttribute("href");
  $("receive").hidden = true;
  $("send").hidden = false;
  $("text").focus();
}
function receive() {
  const code = location.hash.slice(1);
  if (!code) return;
  history.replaceState(null, "", location.pathname); // que el text no quedi a l'adreça ni a l'historial
  try {
    showText(unpack(code));
  } catch {
    $("note").textContent = "Aquest QR no s'ha llegit bé. Torna'l a escanejar.";
  }
}
function showText(text) {
  stopCamera();
  clearTimeout(timer);
  $("text").value = "";
  update();
  $("got").textContent = text;
  $("copy").textContent = "Copia";
  const isLink = /^https?:\/\/\S+$/i.test(text.trim());
  $("open").hidden = !isLink;
  if (isLink) $("open").href = text.trim();
  $("send").hidden = true;
  $("receive").hidden = false;
}

// Del mòbil al PC: la càmera web llegeix el QR que ensenya el mòbil. Tot es fa dins del navegador.
function loadReader() {
  if (window.jsQR) return Promise.resolve();
  return new Promise((ok, fail) => {
    const s = document.createElement("script");
    s.src = "jsQR.js";
    s.onload = ok;
    s.onerror = fail;
    document.head.append(s);
  });
}
function stopCamera() {
  clearTimeout(scanTimer);
  if (stream) stream.getTracks().forEach((t) => t.stop());
  stream = null;
  $("video").srcObject = null;
  $("video").hidden = true;
  $("camera").hidden = true;
}
function cameraError(error) {
  if (error.name === "NotAllowedError") return "El navegador no té permís per fer servir la càmera. Dona-l'hi a la icona que hi ha al costat de l'adreça i torna-ho a provar.";
  if (error.name === "NotFoundError" || !navigator.mediaDevices) return "Aquest aparell no té cap càmera disponible.";
  if (error.name === "NotReadableError") return "Una altra aplicació fa servir la càmera. Tanca-la i torna-ho a provar.";
  return "No s'ha pogut obrir la càmera. Torna-ho a provar.";
}
async function scan() {
  $("send").hidden = true;
  $("camera").hidden = false;
  $("video").hidden = true;
  $("camnote").textContent = "Si el navegador et demana permís per a la càmera, accepta'l.";
  try {
    await loadReader();
    const opened = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } } });
    if ($("camera").hidden) return opened.getTracks().forEach((t) => t.stop()); // s'ha cancel·lat mentre s'obria
    stream = opened;
    const video = $("video");
    video.classList.toggle("mirror", stream.getVideoTracks()[0].getSettings().facingMode !== "environment");
    video.srcObject = stream;
    video.hidden = false;
    await video.play();
    $("camnote").textContent = "Posa-hi la pantalla del mòbil de cara, a un pam. Si surt borrós, allunya'l una mica.";
    look(document.createElement("canvas"));
  } catch (error) {
    if ($("camera").hidden) return;
    stopCamera();
    $("camera").hidden = false;
    $("camnote").textContent = cameraError(error);
  }
}
function look(canvas) {
  const video = $("video");
  if (!stream) return;
  if (video.videoWidth) {
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(video, 0, 0);
    const found = jsQR(ctx.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height, { inversionAttempts: "dontInvert" });
    if (found && found.data) {
      let text = found.data; // un QR qualsevol es mostra tal com és
      if (text.startsWith(`${SITE}#`)) {
        try { text = unpack(text.slice(SITE.length + 1)); } catch { text = ""; }
      }
      if (text) return showText(text);
    }
  }
  scanTimer = setTimeout(look, 120, canvas);
}

$("scan").addEventListener("click", scan);
$("stop").addEventListener("click", () => { stopCamera(); showSend(); });
$("text").addEventListener("input", update);
$("clear").addEventListener("click", () => { $("text").value = ""; update(); $("text").focus(); });
$("again").addEventListener("click", showSend);
$("copy").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText($("got").textContent);
    $("copy").textContent = "Copiat";
  } catch {
    $("copy").textContent = "No s'ha pogut copiar: mantén premut el text";
  }
});
addEventListener("hashchange", receive);
update();
receive();
