"use strict";
const $ = s => document.querySelector(s);
const KANA = "あa いi うu えe おo かka きki くku けke こko さsa しshi すsu せse そso たta ちchi つtsu てte とto なna にni ぬnu ねne のno はha ひhi ふfu へhe ほho まma みmi むmu めme もmo やya ゆyu よyo らra りri るru れre ろro わwa をwo んn".split(" ");
const HIRA = KANA.map(k => [k[0], k.slice(1)]);
const KATA = HIRA.map(([c, r]) => [String.fromCharCode(c.charCodeAt(0) + 96), r]);
const VOCAB = [["桜","さくら","cerezo (flor)"],["寺","てら","templo"],["鳥居","とりい","portal torii"],["水","みず","agua"],["山","やま","montaña"],["猫","ねこ","gato"],["本","ほん","libro"],["こんにちは","こんにちは","hola"],["ありがとう","ありがとう","gracias"],["さようなら","さようなら","adiós"],["先生","せんせい","profesor/a"],["学生","がくせい","estudiante"],["日本","にほん","Japón"],["食べる","たべる","comer"],["飲む","のむ","beber"],["友達","ともだち","amigo/a"]];
const state = { quiz: null, lastScore: null, rows: [] };

function speak(t) {
  if (!("speechSynthesis" in window)) return;
  const u = new SpeechSynthesisUtterance(t); u.lang = "ja-JP"; u.rate = .8;
  speechSynthesis.cancel(); speechSynthesis.speak(u);
}
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* Tabs */
document.querySelectorAll(".tab").forEach(b => b.addEventListener("click", () => {
  document.querySelectorAll(".tab,.panel").forEach(e => e.classList.remove("active"));
  b.classList.add("active"); $("#" + b.dataset.tab).classList.add("active");
}));

/* Kana */
function showKana(set) {
  const g = $("#kanaGrid"); g.textContent = "";
  set.forEach(([c, r]) => {
    const b = document.createElement("button"); b.className = "k"; b.textContent = c;
    const s = document.createElement("small"); s.textContent = r; b.append(s);
    b.addEventListener("click", () => speak(c)); g.append(b);
  });
  $("#btnHira").classList.toggle("on", set === HIRA); $("#btnKata").classList.toggle("on", set === KATA);
}
$("#btnHira").onclick = () => showKana(HIRA); $("#btnKata").onclick = () => showKana(KATA);

/* Flashcards */
let ci = 0, flipped = false;
function drawCard() {
  const [jp, rd, es] = VOCAB[ci];
  $("#cardJp").textContent = jp; $("#cardBack").textContent = flipped ? rd + " · " + es : "Toca para girar";
  $("#count").textContent = (ci + 1) + " / " + VOCAB.length;
}
$("#card").onclick = () => { flipped = !flipped; if (flipped) speak(VOCAB[ci][1]); drawCard(); };
$("#card").onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); $("#card").click(); } };
$("#prev").onclick = () => { ci = (ci + VOCAB.length - 1) % VOCAB.length; flipped = false; drawCard(); };
$("#next").onclick = () => { ci = (ci + 1) % VOCAB.length; flipped = false; drawCard(); };

/* Quiz */
function makeQuestion() {
  const useKana = Math.random() < .5;
  const pool = useKana ? (Math.random() < .5 ? HIRA : KATA).map(([c, r]) => [c, r]) : VOCAB.map(([j, , e]) => [j, e]);
  const [q, a] = pool[Math.floor(Math.random() * pool.length)];
  const wrong = shuffle(pool.filter(p => p[1] !== a)).slice(0, 3).map(p => p[1]);
  return { q, a, opts: shuffle([a, ...wrong]) };
}
function startQuiz() { state.quiz = { i: 0, score: 0, total: 10, cur: makeQuestion() }; drawQuiz(); }
function drawQuiz() {
  const z = state.quiz, box = $("#quizBox"); box.textContent = "";
  if (!z) { const b = document.createElement("button"); b.className = "pill on"; b.textContent = "Empezar quiz (10 preguntas)"; b.onclick = startQuiz; box.append(b); return; }
  if (z.i >= z.total) {
    state.lastScore = { score: z.score, total: z.total };
    const p = document.createElement("p"); p.className = "big";
    p.textContent = "¡Terminaste! Aciertos: " + z.score + " de " + z.total + " (" + calcPercent(z.score, z.total) + "%). Guárdalo en Progreso.";
    const b = document.createElement("button"); b.className = "pill on"; b.textContent = "Repetir quiz"; b.onclick = startQuiz;
    box.append(p, b); $("#lastScore").textContent = "Último resultado: " + z.score + "/" + z.total; return;
  }
  const q = document.createElement("div"); q.className = "q"; q.textContent = z.cur.q;
  const info = document.createElement("p"); info.className = "hint"; info.textContent = "Pregunta " + (z.i + 1) + " de " + z.total + " · ¿Qué significa / cómo se lee?";
  const o = document.createElement("div"); o.className = "opts";
  z.cur.opts.forEach(t => {
    const b = document.createElement("button"); b.className = "opt"; b.textContent = t;
    b.onclick = () => {
      const ok = t === z.cur.a; if (ok) z.score++;
      b.classList.add(ok ? "ok" : "bad");
      o.querySelectorAll(".opt").forEach(x => { x.disabled = true; if (x.textContent === z.cur.a) x.classList.add("ok"); });
      setTimeout(() => { z.i++; z.cur = makeQuestion(); drawQuiz(); }, 900);
    };
    o.append(b);
  });
  box.append(q, info, o);
}

/* Form: validación, cálculo y tabla */
function calcPercent(score, total) { return total > 0 ? Math.round(score / total * 100) : 0; }
function validate(name, email, level) {
  const e = [];
  if (name.trim().length < 2) e.push("Escribe tu nombre (mínimo 2 letras).");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) e.push("Escribe un correo válido.");
  if (!level) e.push("Elige tu nivel.");
  if (!state.lastScore) e.push("Primero completa un quiz.");
  return e;
}
function renderRows() {
  const tb = $("#rows"); tb.textContent = "";
  state.rows.forEach(r => {
    const tr = document.createElement("tr");
    [r.name, r.level, r.score + "/" + r.total, r.pct + "%"].forEach(v => { const td = document.createElement("td"); td.textContent = v; tr.append(td); });
    tb.append(tr);
  });
  const n = state.rows.length, avg = n ? Math.round(state.rows.reduce((s, r) => s + r.pct, 0) / n) : 0;
  $("#total").textContent = n ? "Resultados guardados: " + n + " · Promedio: " + avg + "%" : "Aún no hay resultados guardados.";
}
$("#form").addEventListener("submit", ev => {
  ev.preventDefault();
  const name = $("#name").value, email = $("#email").value, level = $("#level").value;
  const errs = validate(name, email, level);
  $("#errors").textContent = errs.join(" ");
  if (errs.length) return;
  const { score, total } = state.lastScore;
  state.rows.push({ name: name.trim(), level, score, total, pct: calcPercent(score, total) });
  renderRows(); $("#form").reset(); state.lastScore = null; $("#lastScore").textContent = "Resultado guardado. ¡Haz otro quiz!";
});

/* Pétalos de sakura */
(function () {
  const c = $("#petals"), x = c.getContext("2d");
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  let W, H; const P = [];
  const size = () => { W = c.width = innerWidth; H = c.height = innerHeight; }; size(); addEventListener("resize", size);
  for (let i = 0; i < 35; i++) P.push({ x: Math.random() * 1500, y: Math.random() * 900, r: 5 + Math.random() * 7, s: .6 + Math.random() * 1.2, a: Math.random() * 6.28, w: Math.random() * .03 + .01 });
  (function loop() {
    x.clearRect(0, 0, W, H);
    P.forEach(p => {
      p.y += p.s; p.a += p.w; p.x += Math.sin(p.a) * 1.1 + .4;
      if (p.y > H + 20) { p.y = -20; p.x = Math.random() * W; } if (p.x > W + 20) p.x = -20;
      x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.fillStyle = "rgba(247,160,185,.8)";
      x.beginPath(); x.ellipse(0, 0, p.r, p.r * .6, 0, 0, 6.28); x.fill(); x.restore();
    });
    requestAnimationFrame(loop);
  })();
})();

showKana(HIRA); drawCard(); drawQuiz(); renderRows();
