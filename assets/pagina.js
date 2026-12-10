/*
  pagina.js · o que faz a página se mexer.
  Você NÃO precisa mexer neste arquivo. As 3 trocas ficam no topo do index.html.

  O que tem aqui:
  1. Os botões de compra: todos recebem o link do window.PAGINA.linkDoCheckout.
  2. Oferta fechada até o pitch (opcional, desligada por padrão).
  3. As animações da página (fundo de pontos, entrada na rolagem, sequências, textos).
  4. As partes que respondem ao toque (semente, "toque para ver", equipe, Super Cérebro).
*/
(function () {
  "use strict";
  var C = window.PAGINA || {};
  var html = document.documentElement;
  var reduzir = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- 1. Link do checkout em todos os botões ---------- */
  var LINK_VAZIO = /COLE_AQUI/i;

  function linkFinal(base) {
    if (!base || LINK_VAZIO.test(base)) return "";
    if (C.passarUtm === false) return base;
    try {
      var url = new URL(base, location.href);
      var qs = new URLSearchParams(location.search);
      qs.forEach(function (v, k) {
        if (!url.searchParams.has(k)) url.searchParams.set(k, v);
      });
      /* A Hotmart descarta os UTM e só guarda o src: garante que a origem vá nele. */
      if (!url.searchParams.has("src")) {
        var o = (qs.get("utm_content") || qs.get("utm_campaign") || "pagina-orayon").replace(/[^A-Za-z0-9_-]/g, "").slice(0, 60);
        url.searchParams.set("src", o || "pagina-orayon");
      }
      return url.toString();
    } catch (e) { return base; }
  }

  function ligarBotoes() {
    var link = linkFinal(C.linkDoCheckout);
    document.querySelectorAll("[data-checkout]").forEach(function (a) {
      a.setAttribute("href", link || "#");
      a.addEventListener("click", function (ev) {
        if (!link) {
          ev.preventDefault();
          alert("Falta colocar o seu link de afiliado.\nAbra o index.html e troque o link em TROQUE AQUI 2.");
          return;
        }
        if (typeof window.fbq === "function") { try { window.fbq("trackCustom", "ClicouComprar", { value: 397, currency: "BRL", content_name: "Agency Machine" }); } catch (e) {} }
      });
    });
    var nao = linkFinal(C.linkDoNao);
    document.querySelectorAll("[data-link-nao]").forEach(function (a) {
      if (nao) a.setAttribute("href", nao);
      else { a.style.display = "none"; if (a.parentElement) a.parentElement.classList.add("u1-botoes--um"); }
    });
    document.querySelectorAll("[data-plataforma]").forEach(function (s) {
      if (C.plataforma) s.textContent = "Compra segura pela " + C.plataforma;
      else { var li = s.closest("li"); if (li) li.style.display = "none"; }
    });
    /* Preço junto de cada botão de compra (fora da seção que já mostra o preço) */
    document.querySelectorAll("[data-checkout]").forEach(function (a) {
      var sec = a.closest("section") || document.body;
      if (sec.textContent.indexOf("38,68") !== -1) return;
      if (a.nextElementSibling && a.nextElementSibling.classList.contains("preco-linha")) return;
      var d = document.createElement("div");
      d.className = "preco-linha";
      d.innerHTML = '<strong>R$ 397 à vista no Pix ou 12x de R$ 38,68</strong><small>No checkout, o Pix fica logo abaixo do cartão.</small>';
      a.insertAdjacentElement("afterend", d);
    });
    if (C.videoHorizontal) document.querySelectorAll(".vsl-moldura").forEach(function (v) { v.classList.add("vsl-moldura--horizontal"); });
  }

  /* ---------- 2. Oferta fechada até o pitch (opcional) ---------- */
  function ofertaFechada() {
    var seg = Number(C.abrirOfertaNoSegundo || 0);
    var escolha = document.querySelector(".u1-escolha");
    function abrir() {
      html.setAttribute("data-aberta", "true");
      if (escolha) {
        escolha.classList.add("u1-escolha--aberta");
        escolha.removeAttribute("aria-hidden");
        escolha.removeAttribute("inert");
        escolha.setAttribute("data-aberta", "true");
      }
    }
    if (!seg || seg <= 0) { abrir(); return; }
    html.setAttribute("data-aberta", "false");
    setTimeout(abrir, seg * 1000);
  }

  /* ---------- 3a. Fundo de pontos (canvas atrás do vídeo e da oferta) ---------- */
  var CORES = [[255, 195, 81], [255, 138, 31], [255, 75, 41], [200, 22, 12]];
  var PARADAS = [0, 0.337, 0.688, 1];
  var SIMBOLOS = ".:-=+*#%";
  function ruido(a, b, c) { var n = 43758.5453 * Math.sin(12.9898 * a + 78.233 * b + 37.719 * c); return n - Math.floor(n); }
  function corNoGradiente(t) {
    t = Math.min(1, Math.max(0, t));
    var i = 0;
    while (i < PARADAS.length - 2 && t > PARADAS[i + 1]) i++;
    var k = (t - PARADAS[i]) / (PARADAS[i + 1] - PARADAS[i]);
    return CORES[i].map(function (v, j) { return Math.round(v + (CORES[i + 1][j] - v) * k); });
  }
  function fundoDePontos(canvas) {
    var grade = canvas.closest(".fundo-grade");
    var alvo = grade && grade.dataset.alvo ? document.querySelector(grade.dataset.alvo) : null;
    if (!grade || !alvo) return;
    var ctx = canvas.getContext("2d");
    var L = 0, A = 0, passo = 14, cx = 0, cy = 0, altura = 0, meio = 0, visivel = false, raf = 0, ultimo = 0, colunas = [];
    function desenhar(t) {
      ctx.clearRect(0, 0, L, A);
      var alcance = Math.max(1, Math.max(cx, L - cx) - meio);
      var semente = Math.floor(t / 140);
      colunas.forEach(function (col) {
        var dist = Math.min(1, Math.max(0, Math.abs(col.x - cx) - meio) / alcance);
        var n = Math.round(Math.pow(1 - dist, 1.25) * (0.4 + 0.6 * Math.abs(Math.sin(0.0011 * t * col.ritmo + col.fase) * Math.sin(6e-4 * t + 0.018 * col.x))) * altura / passo);
        for (var e = -n; e <= n; e++) {
          var y = cy + e * passo, h = 1 - Math.abs(e) / (n + 1);
          var cor = corNoGradiente(col.x / L * 0.8 + y / A * 0.2);
          var alfa = (0.18 + 0.62 * h) * (1 - 0.6 * dist);
          var s = Math.min(SIMBOLOS.length - 1, Math.floor((0.7 * h + 0.3 * ruido(col.x, e, semente)) * SIMBOLOS.length));
          ctx.fillStyle = "rgba(" + cor[0] + "," + cor[1] + "," + cor[2] + "," + alfa.toFixed(3) + ")";
          ctx.fillText(SIMBOLOS[s], col.x, y);
        }
      });
    }
    function quadro(t) {
      if (!visivel) return;
      raf = requestAnimationFrame(quadro);
      if (t - ultimo < 50) return;
      ultimo = t; desenhar(t);
    }
    new IntersectionObserver(function (en) {
      visivel = en[0].isIntersecting; cancelAnimationFrame(raf);
      if (visivel && !reduzir) raf = requestAnimationFrame(quadro);
    }).observe(canvas);
    new ResizeObserver(function () {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      L = canvas.clientWidth; A = canvas.clientHeight;
      canvas.width = Math.round(L * dpr); canvas.height = Math.round(A * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      passo = L < 768 ? 11 : 14;
      ctx.font = (passo - 3) + "px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      var rc = canvas.getBoundingClientRect(), ra = alvo.getBoundingClientRect();
      var esq = ra.left - rc.left - passo, dir = ra.right - rc.left + passo;
      cx = (esq + dir) / 2; meio = (dir - esq) / 2; cy = ra.top - rc.top + ra.height / 2;
      altura = Math.min(0.45 * ra.height, 340);
      colunas = [];
      for (var x = cx % passo; x < L; x += passo) {
        if (x > esq && x < dir) continue;
        colunas.push({ x: x, fase: ruido(x, 1, 2) * Math.PI * 2, ritmo: 0.6 + 1.2 * ruido(x, 3, 4) });
      }
      desenhar(ultimo);
    }).observe(grade);
    canvas.classList.add("on");
  }

  /* ---------- 3b. Entrada na rolagem (listas que aparecem conforme você desce) ---------- */
  function entradaNaRolagem() {
    var itens = [].slice.call(document.querySelectorAll(".tm [data-entrada-rolagem] > *"));
    var trilho = document.querySelector(".tm .recebe__trilho");
    var raf = 0;
    function medir() {
      raf = 0;
      var h = innerHeight;
      itens.forEach(function (el) {
        var t = el.getBoundingClientRect().top / h;
        el.style.setProperty("--entrada", Math.min(1, Math.max(0, (0.95 - t) / (0.95 - 0.72))).toFixed(3));
      });
      if (trilho) {
        var r = trilho.getBoundingClientRect();
        trilho.style.setProperty("--trilho", (100 * Math.min(1, Math.max(0, (0.6 * h - r.top) / r.height))).toFixed(1) + "%");
      }
    }
    function pedir() { if (!raf) raf = requestAnimationFrame(medir); }
    addEventListener("scroll", pedir, { passive: true });
    addEventListener("resize", pedir);
    medir();
  }

  /* ---------- 3c. Sequências (as cenas que avançam sozinhas: data-seq="etapa:ms,...") ---------- */
  function irParaEtapa(el, etapa) {
    el.dataset.etapa = String(etapa);
    el.querySelectorAll("[data-de]").forEach(function (x) {
      var ligado = etapa >= Number(x.dataset.de) && (!x.dataset.ate || etapa <= Number(x.dataset.ate));
      x.toggleAttribute("data-on", ligado);
    });
    el.querySelectorAll(".v2-estado").forEach(function (x) {
      x.dataset.x = String(Math.max(0, Math.min(3, etapa - Number(x.dataset.b))));
    });
    var soma = el.querySelector(".v2-soma");
    if (soma) {
      var total = [].slice.call(el.querySelectorAll(".v2-painel__linha[data-on] .mono")).reduce(function (s, m) {
        return s + Number(m.textContent.replace(/\D/g, ""));
      }, 0);
      soma.textContent = "R$ " + (total / 100).toFixed(2).replace(".", ",");
    }
  }
  function sequencias() {
    var lista = [].slice.call(document.querySelectorAll(".tm [data-seq]")).map(function (el) {
      return { el: el, passos: el.dataset.seq.split(",").map(function (p) { return p.split(":").map(Number); }), i: 0, t: 0 };
    });
    function rodar(s) {
      irParaEtapa(s.el, s.passos[s.i][0]);
      s.t = setTimeout(function () { s.i = (s.i + 1) % s.passos.length; rodar(s); }, s.passos[s.i][1]);
    }
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (e) {
        var s = lista.filter(function (x) { return x.el === e.target; })[0];
        clearTimeout(s.t);
        if (e.isIntersecting && !reduzir) { s.i = 0; rodar(s); }
        else irParaEtapa(s.el, s.passos[s.passos.length - 1][0]);
      });
    }, { threshold: 0.35 });
    lista.forEach(function (s) { io.observe(s.el); });
  }

  /* ---------- 3d. Texto que "embaralha" ao aparecer (os destaques em laranja) ---------- */
  function textoEmbaralhado() {
    var SINAIS = "#%&*+=<>/:-01";
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (e) {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        var el = e.target;
        if (el.getClientRects().length > 1) { delete el.dataset.embaralhado; el.classList.add("grad-texto--fluido"); return; }
        var txt = el.textContent || "", ini = performance.now(), ult = -1;
        (function passo(agora) {
          var p = Math.min(1, (agora - ini) / 900);
          if (p >= 1) { delete el.dataset.embaralhado; return; }
          var q = Math.floor((agora - ini) / 45);
          if (q !== ult) {
            ult = q;
            var k = Math.floor(p * txt.length);
            el.dataset.embaralhado = txt.slice(0, k) + txt.slice(k).split("").map(function (c) {
              return c === " " ? " " : SINAIS[(Math.random() * SINAIS.length) | 0];
            }).join("");
          }
          requestAnimationFrame(passo);
        })(ini);
      });
    }, { threshold: 0.6 });
    document.querySelectorAll(".tm .grad-texto[data-emb]:not([data-sem-embaralhar])").forEach(function (el) {
      el.dataset.embaralhado = el.textContent || "";
      io.observe(el);
    });
  }

  /* ---------- 3e. Blocos que aparecem ao entrar na tela (.rv) e barra de progresso ---------- */
  function aparecer() {
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { threshold: 0.15 });
    document.querySelectorAll(".tm .rv").forEach(function (el) { el.classList.remove("in"); io.observe(el); });
  }
  function barraDeProgresso() {
    var barra = document.querySelector(".tm .progress");
    if (!barra) return;
    var raf = 0;
    function medir() {
      raf = 0;
      var max = document.documentElement.scrollHeight - innerHeight;
      barra.style.setProperty("--p", max > 0 ? String(Math.min(1, scrollY / max)) : "0");
    }
    addEventListener("scroll", function () { if (!raf) raf = requestAnimationFrame(medir); }, { passive: true });
    medir();
  }

  /* ---------- 4a. A Semente (a agência nascendo) ---------- */
  function semente() {
    var nsc = document.querySelector(".nsc");
    if (!nsc) return;
    var nos = [].slice.call(nsc.querySelectorAll(".nsc-no"));
    var arq = nsc.querySelector(".nsc-arq");
    var botao = nsc.querySelector(".sem-seed");
    var barra = nsc.querySelector(".nsc-barra");
    var barraOriginal = barra ? barra.innerHTML : "";
    var finais = nsc.querySelectorAll(".nsc-final, .nsc-denovo");
    var timers = [];
    function limpar() { timers.forEach(clearTimeout); timers = []; }
    function estadoInicial() {
      nsc.dataset.s = "idle";
      nos.forEach(function (n) { n.classList.remove("is-on"); n.tabIndex = -1; });
      if (arq) arq.classList.remove("is-on");
      finais.forEach(function (f) { f.classList.remove("is-on"); });
      if (botao) botao.disabled = false;
    }
    function tocar() {
      limpar();
      estadoInicial();
      nsc.dataset.s = "open";
      if (botao) botao.disabled = true;
      if (arq) arq.classList.add("is-on");
      var pares = Math.ceil(nos.length / 2);
      for (var k = 0; k < pares; k++) {
        (function (k) {
          timers.push(setTimeout(function () {
            var a = nos[2 * k], b = nos[2 * k + 1];
            if (a) a.classList.add("is-on");
            if (b) b.classList.add("is-on");
            var nome = (b || a).querySelector(".sr-only");
            if (barra && nome) barra.innerHTML = '<span class="nsc-nome">' + nome.textContent + "</span>";
          }, 600 + k * 300));
        })(k);
      }
      timers.push(setTimeout(function () {
        nsc.dataset.s = "done";
        nos.forEach(function (n) { n.tabIndex = 0; });
        if (barra) barra.innerHTML = barraOriginal;
        finais.forEach(function (f) { f.classList.add("is-on"); });
      }, 600 + pares * 300 + 900));
    }
    if (botao) botao.addEventListener("click", tocar);
    var denovo = nsc.querySelector(".nsc-denovo button");
    if (denovo) denovo.addEventListener("click", tocar);
    if (reduzir) return;
    estadoInicial();
    var io = new IntersectionObserver(function (en) {
      if (en[0].isIntersecting) { io.disconnect(); tocar(); }
    }, { threshold: 0.45 });
    io.observe(nsc);
  }

  /* ---------- 4b. "Toque para ver a tecnologia funcionando" ---------- */
  function comoFunciona() {
    var cfn = document.querySelector(".cfn");
    if (!cfn) return;
    var botao = cfn.querySelector(".cfn-botao");
    var pedido = cfn.querySelector(".cfn-pedido");
    var pedidoOriginal = pedido.innerHTML;
    var nos = [].slice.call(cfn.querySelectorAll(".cfn-no"));
    var barra = cfn.querySelector(".cfn-barra i");
    var pct = cfn.querySelector(".cfn-progresso b");
    var FRASE = "Quero o funil do meu curso no ar.";
    var timers = [];
    function progresso(v) { barra.style.width = v + "%"; pct.textContent = v + "%"; }
    function tocar() {
      timers.forEach(clearTimeout); timers = [];
      nos.forEach(function (n) { n.classList.remove("is-on"); });
      progresso(0);
      cfn.dataset.fase = "pede";
      var cursor = '<span aria-hidden="true" class="cfn-cursor"></span>';
      var palavras = FRASE.split(" ");
      palavras.forEach(function (_, i) {
        timers.push(setTimeout(function () { pedido.innerHTML = palavras.slice(0, i + 1).join(" ") + cursor; }, 250 + i * 190));
      });
      var t0 = 250 + palavras.length * 190 + 300;
      timers.push(setTimeout(function () {
        cfn.dataset.fase = "monta";
        pedido.textContent = FRASE;
        var dur = 6000, ini = performance.now();
        (function anda(agora) {
          var p = Math.min(1, (agora - ini) / dur);
          progresso(Math.round(p * 100));
          var acesos = Math.min(nos.length, Math.floor(p * nos.length + 0.15));
          nos.forEach(function (n, i) { n.classList.toggle("is-on", i < acesos); });
          if (p < 1) timers.push(setTimeout(function () { requestAnimationFrame(anda); }, 60));
          else {
            cfn.dataset.fase = "fim";
            botao.setAttribute("aria-label", "Ver de novo");
          }
        })(ini);
      }, t0));
    }
    botao.addEventListener("click", tocar);
    pedido.innerHTML = pedidoOriginal;
  }

  /* ---------- 4c. A equipe: abrir a ficha de cada profissional ---------- */
  function equipe() {
    var botoes = [].slice.call(document.querySelectorAll(".tms-prof"));
    var fichas = [].slice.call(document.querySelectorAll("dialog.eq-modal"));
    if (!botoes.length || !fichas.length) return;
    var aberta = null;
    function fechar() { if (aberta) { aberta.close(); aberta = null; } }
    function abrir(i) {
      fechar();
      var d = fichas[i % fichas.length];
      if (typeof d.showModal === "function") d.showModal(); else d.setAttribute("open", "");
      aberta = d;
    }
    botoes.forEach(function (b, i) { b.addEventListener("click", function () { abrir(i); }); });
    fichas.forEach(function (d, i) {
      d.addEventListener("click", function (ev) {
        var alvo = ev.target;
        if (alvo === d) { fechar(); return; }
        if (alvo.closest(".eq-proximo")) { abrir(i + 1); return; }
        if (alvo.closest(".eq-modal-x") || (alvo.closest(".flx-btn") && !alvo.closest(".eq-proximo"))) fechar();
      });
      d.addEventListener("close", function () { if (aberta === d) aberta = null; });
    });
  }

  /* ---------- 4c2. A equipe: cada área anima quando entra na tela ---------- */
  function equipeCenas() {
    var times = [].slice.call(document.querySelectorAll(".tms-time"));
    if (!times.length) return;
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (e) {
        var j = e.target.querySelector(".tms-janela");
        e.target.classList.toggle("is-ativo", e.isIntersecting);
        if (j) j.classList.toggle("is-parado", !e.isIntersecting);
      });
    }, { threshold: 0.3 });
    times.forEach(function (t) {
      t.classList.remove("is-ativo");
      var j = t.querySelector(".tms-janela"); if (j) j.classList.add("is-parado");
      io.observe(t);
    });
  }

  /* ---------- 4d. Super Cérebro: passa sozinho por cada profissional, e responde ao toque ---------- */
  function superCerebro() {
    var scb = document.querySelector(".scb");
    if (!scb) return;
    var nos = [].slice.call(scb.querySelectorAll(".scb-no"));
    var fios = [].slice.call(scb.querySelectorAll(".scb-fio"));
    var peca = scb.querySelector(".scb-peca");
    var nome = scb.querySelector(".scb-cartao__nome");
    var texto = scb.querySelector(".scb-cartao__txt");
    var FRASES = (window.PAGINA_TEXTOS && window.PAGINA_TEXTOS.superCerebro) || [];
    var atual = 0, tFase = 0, tProx = 0, visivel = false;
    function ativar(i) {
      atual = (i + nos.length) % nos.length;
      nos.forEach(function (x, j) {
        x.classList.toggle("is-ativo", j === atual);
        var ic = x.querySelector(".u-ico"); if (ic) ic.classList.toggle("u-ico--cheio", j === atual);
      });
      fios.forEach(function (f, j) {
        f.classList.toggle("is-ativo", j === atual);
        f.style.setProperty("--k", String((j - atual + fios.length) % fios.length));
      });
      var li = nos[atual].closest(".scb-no-wrap");
      if (peca && li) { peca.style.setProperty("--x", li.style.left); peca.style.setProperty("--y", li.style.top); }
      var f = FRASES[atual];
      if (f) { nome.textContent = f[0]; texto.textContent = f[1]; }
      scb.dataset.fase = "";
      void scb.offsetWidth;
      scb.dataset.fase = "sobe";
      clearTimeout(tFase); clearTimeout(tProx);
      tFase = setTimeout(function () { scb.dataset.fase = "espalha"; }, 900);
      if (visivel && !reduzir) tProx = setTimeout(function () { ativar(atual + 1); }, 3200);
    }
    nos.forEach(function (b, i) { b.addEventListener("click", function () { ativar(i); }); });
    new IntersectionObserver(function (en) {
      visivel = en[0].isIntersecting;
      clearTimeout(tProx);
      if (visivel) ativar(atual);
    }, { threshold: 0.3 }).observe(scb);
  }

  /* ---------- 4e. Faixa de urgência com a data de hoje (página do Orquestrador) ---------- */
  function dataDeHoje() {
    var alvo = document.querySelector(".u1-barra__data");
    if (!alvo) return;
    var d = new Date();
    var dias = ["DOMINGO", "SEGUNDA-FEIRA", "TERÇA-FEIRA", "QUARTA-FEIRA", "QUINTA-FEIRA", "SEXTA-FEIRA", "SÁBADO"];
    var dd = String(d.getDate()).padStart(2, "0"), mm = String(d.getMonth() + 1).padStart(2, "0");
    alvo.textContent = dd + "/" + mm + "/" + d.getFullYear() + ", " + dias[d.getDay()];
  }

  /* ---------- 5. Eventos do vídeo no pixel (ajudam a achar quem assiste) ---------- */
  function eventosDoVideo() {
    var v = document.getElementById("vsl");
    if (!v || typeof window.fbq !== "function") return;
    var feitos = {};
    function marca(nome) { if (feitos[nome]) return; feitos[nome] = 1; try { window.fbq("trackCustom", nome); } catch (e) {} }
    var som = document.getElementById("vsl-som");
    function ligarSom() {
      v.muted = false; v.loop = false; v.currentTime = 0; v.play();
      if (som) som.style.display = "none";
      marca("VSL_Play");
    }
    if (som) som.addEventListener("click", ligarSom);
    v.addEventListener("volumechange", function () { if (!v.muted) { v.loop = false; if (som) som.style.display = "none"; marca("VSL_Play"); } });
    v.addEventListener("timeupdate", function () {
      if (!v.duration || v.muted) return;
      var p = v.currentTime / v.duration;
      if (p >= 0.25) marca("VSL_25");
      if (p >= 0.5) marca("VSL_50");
      if (p >= 0.75) marca("VSL_75");
    });
    v.addEventListener("ended", function () { marca("VSL_100"); });
  }

  /* ---------- Vídeo carrega depois da página (o texto e o botão chegam primeiro) ---------- */
  function videoDepois() {
    var v = document.getElementById("vsl");
    if (!v) return;
    var s = v.querySelector("source[data-src]");
    if (!s) return;
    var feito = false;
    function vai() {
      if (feito) return; feito = true;
      s.src = s.getAttribute("data-src");
      v.preload = "auto";
      v.load();
      var p = v.play(); if (p && p.catch) p.catch(function () {});
    }
    if (document.readyState === "complete") setTimeout(vai, 300);
    else window.addEventListener("load", function () { setTimeout(vai, 300); });
    ["pointerdown", "touchstart", "scroll", "keydown"].forEach(function (ev) { window.addEventListener(ev, vai, { once: true, passive: true }); });
  }

  function iniciar() {
    videoDepois();
    eventosDoVideo();
    ligarBotoes();
    ofertaFechada();
    dataDeHoje();
    document.querySelectorAll(".tm .fundo-grade__pontos").forEach(fundoDePontos);
    entradaNaRolagem();
    sequencias();
    textoEmbaralhado();
    aparecer();
    barraDeProgresso();
    semente();
    comoFunciona();
    equipe();
    equipeCenas();
    superCerebro();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar);
  else iniciar();
})();
