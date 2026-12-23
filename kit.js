/* Kit Hoxydre : comportements des composants. Aucun suivi, aucun appel externe. Sans ce fichier,
   le site reste lisible (menu déplié, une photo, formulaire en une page). */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const el = (tag, props = {}, ...children) => {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
  };
  const icon = (d) => {
    const box = document.createElement("span");
    box.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
    return box.firstChild;
  };
  const iconButton = (label, d) => {
    const b = el("button", { type: "button" }, icon(d));
    b.setAttribute("aria-label", label);
    return b;
  };
  const arrows = (before, after) => {
    const list = [iconButton(before, "M15 5l-7 7 7 7"), iconButton(after, "M9 5l7 7-7 7")];
    return { box: el("div", { className: "fleches" }, ...list), list };
  };
  const closeButton = () => {
    const b = iconButton("Fermer", "M5 5l14 14M19 5L5 19");
    b.className = "fermer";
    return b;
  };

  /* Menu replié sur téléphone */
  const header = $(".site-header");
  const nav = header && $("nav", header);
  if (nav) {
    const b = el("button", { type: "button", className: "menu-bouton", textContent: "Menu" });
    const open = (on) => {
      header.classList.toggle("ouvert", on);
      b.setAttribute("aria-expanded", String(on));
    };
    b.onclick = () => open(!header.classList.contains("ouvert"));
    nav.before(b);
    nav.addEventListener("click", (e) => e.target.closest("a") && open(false));
    header.classList.add("replie");
    open(false);
  }

  /* Éclat qui traverse le logo */
  $$(".reflet").forEach((box) => {
    const img = $("img", box);
    if (!img) return;
    box.style.setProperty("--masque", `url("${img.src}")`);
    box.classList.add("pret");
  });

  /* Scène d'ouverture « à nettoyer » : <section class="scene" data-scene="essuie">. Le visiteur
     fait le travail du métier : il essuie la vitre, et chaque lieu nettoyé dit son nom et mène à sa
     page. Une consigne l'explique ; sans geste, la raclette passe seule. */
  $$('.scene[data-scene="essuie"]').forEach((scene) => {
    const places = $$(".lieux > li", scene);
    if (!places.length || calm) return;
    const canvas = el("canvas");
    const g = canvas.getContext("2d", { willReadFrequently: true });
    const touch = matchMedia("(pointer: coarse)").matches;
    const hint = el("p", { className: "consigne" });
    const tool = el("span", { className: "raclette" });
    const next = el("button", { type: "button", className: "suivant", textContent: "Nettoyer le lieu suivant" });
    [canvas, tool].forEach((x) => x.setAttribute("aria-hidden", "true"));
    hint.setAttribute("role", "status");
    scene.classList.add("vivante");
    scene.append(canvas, hint, tool, next);
    let current = 0, run = 0, last = null, clean = true, idle = 0, moves = 0, width = 0;
    const photo = () => $("img", places[current]);
    const size = () => Math.max(90, canvas.width * (touch ? 0.3 : 0.15));
    const mist = () => {
      const img = photo();
      const w = (canvas.width = width = scene.clientWidth), h = (canvas.height = scene.clientHeight);
      const k = Math.max(w / img.naturalWidth, h / img.naturalHeight);
      const iw = img.naturalWidth * k, ih = img.naturalHeight * k;
      const small = el("canvas", { width: Math.ceil(w / 22), height: Math.ceil(h / 22) });
      small.getContext("2d").drawImage(img, (w - iw) / 44, (h - ih) / 44, iw / 22, ih / 22);
      g.globalCompositeOperation = "source-over";
      g.imageSmoothingQuality = "high";
      g.drawImage(small, 0, 0, w, h);
      g.fillStyle = "rgba(232,238,238,.62)";
      g.fillRect(0, 0, w, h);
      /* gouttes : on reconnaît une vitre, pas une photo floue */
      for (let i = 0; i < w * h / 5200; i++) {
        const x = Math.random() * w, y = Math.random() * h, r = 0.8 + Math.random() ** 3 * 5;
        g.fillStyle = `rgba(255,255,255,${0.25 + Math.random() * 0.4})`;
        g.beginPath();
        g.ellipse(x, y, r, r * 1.25, 0, 0, 7);
        g.fill();
        g.fillStyle = "rgba(20,34,38,.16)";
        g.fillRect(x - r * 0.4, y + r * 0.8, r * 0.8, r * 0.4);
      }
      g.globalCompositeOperation = "destination-out";
      g.lineCap = "butt";
    };
    const stroke = (x, y, wide) => {
      const [a, b] = last || [x - 1, y];
      for (const [k, alpha] of [[1, 0.35], [0.9, 1]]) {
        g.globalAlpha = alpha;
        g.lineWidth = wide * k;
        g.lineCap = "round";
        g.beginPath();
        g.moveTo(a, b);
        g.lineTo(x, y);
        g.stroke();
      }
      g.globalAlpha = 1;
      last = [x, y];
    };
    const wiped = () => {
      try { g.getImageData(0, 0, 1, 1); } catch { return 0; } /* page ouverte depuis un dossier */
      let seen = 0, open = 0;
      /* le panneau cache une partie de la vitre : compter seulement ce que le visiteur peut essuyer */
      const box = scene.getBoundingClientRect(), panel = $(".enseigne-scene", scene)?.getBoundingClientRect();
      for (let y = 0.1; y < 1; y += 0.16)
        for (let x = 0.05; x < 1; x += 0.09) {
          const px = canvas.width * x, py = canvas.height * y, cx = box.left + px, cy = box.top + py;
          if (panel && cx > panel.left && cx < panel.right && cy > panel.top && cy < panel.bottom) continue;
          seen++;
          if (g.getImageData(px, py, 1, 1).data[3] < 40) open++;
        }
      return seen ? open / seen : 0;
    };
    const done = () => {
      clean = true;
      run++;
      clearTimeout(idle);
      g.clearRect(0, 0, canvas.width, canvas.height);
      scene.classList.add("propre");
      hint.textContent = "";
    };
    const squeegee = (ms) => {
      const mine = ++run, w = canvas.width, h = canvas.height, rows = 3, band = h / rows;
      let start = 0, row = -1;
      const frame = (t) => {
        if (mine !== run) return;
        start ||= t;
        const k = Math.min((t - start) / ms, 0.9999), r = Math.floor(k * rows), u = k * rows - r;
        if (r !== row) { row = r; last = null; }
        const x = r % 2 ? w * 1.1 - u * w * 1.2 : u * w * 1.2 - w * 0.1;
        stroke(x, band * (r + 0.5), band * 1.25);
        tool.style.transform = `translate(${x}px, ${band * (r + 0.5)}px)`;
        if (k < 0.9999) requestAnimationFrame(frame);
        else done();
      };
      scene.classList.add("geste");
      requestAnimationFrame(frame);
    };
    const show = async (n) => {
      current = n % places.length;
      const mine = ++run, img = photo();
      await img.decode().catch(() => {});
      if (mine !== run || !img.naturalWidth) return;
      places.forEach((p, i) => p.classList.toggle("ici", i === current));
      scene.classList.remove("propre", "geste");
      mist();
      clean = false;
      moves = 0;
      last = null;
      hint.textContent = touch ? "Passez le doigt pour nettoyer la vitre" : "Passez la souris pour nettoyer la vitre";
      clearTimeout(idle);
      idle = setTimeout(() => !clean && squeegee(2200), 6500);
    };
    scene.addEventListener("pointermove", (e) => {
      const r = scene.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      if (clean) return;
      scene.classList.add("geste");
      tool.style.transform = `translate(${x}px, ${y}px)`;
      run++;
      stroke(x, y, size());
      clearTimeout(idle);
      idle = setTimeout(() => !clean && squeegee(1500), 2600);
      if (++moves % 12 === 0 && wiped() > 0.55) squeegee(900);
    }, { passive: true });
    scene.addEventListener("pointerleave", () => (last = null));
    next.onclick = () => show(current + 1);
    if (places.length < 2) next.remove();
    addEventListener("resize", () => {
      if (scene.clientWidth === width) return;
      if (clean) { canvas.width = width = scene.clientWidth; canvas.height = scene.clientHeight; }
      else show(current);
    });
    show(0);
  });

  /* Photos du premier écran. data-essuie : la photo arrive embuée, un coup de raclette la découvre,
     et le visiteur peut l'essuyer lui-même. Une photo remplace l'autre par le même geste. */
  $$(".vue").forEach((box) => {
    const photos = $$("img", box);
    if (!photos.length) return;
    const wipes = box.hasAttribute("data-essuie") && !calm;
    const canvas = el("canvas");
    const g = canvas.getContext("2d");
    let current = 0, run = 0, last = null, width = 0;
    if (wipes) {
      canvas.setAttribute("aria-hidden", "true");
      photos.at(-1).after(canvas);
    }
    const mist = () => {
      const img = photos[current];
      const w = (canvas.width = width = box.clientWidth), h = (canvas.height = box.clientHeight);
      const k = Math.max(w / img.naturalWidth, h / img.naturalHeight);
      const [px, py] = getComputedStyle(img).objectPosition.split(" ").map((v) => parseFloat(v) / 100);
      const iw = img.naturalWidth * k, ih = img.naturalHeight * k;
      const small = el("canvas", { width: Math.ceil(w / 14), height: Math.ceil(h / 14) });
      small.getContext("2d").drawImage(img, ((w - iw) * px) / 14, ((h - ih) * py) / 14, iw / 14, ih / 14);
      g.globalCompositeOperation = "source-over";
      g.imageSmoothingQuality = "high";
      g.drawImage(small, 0, 0, w, h);
      g.fillStyle = "rgba(246,250,248,.55)";
      g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = "destination-out";
      g.lineCap = "round";
    };
    const stroke = (x, y, size) => {
      const [a, b] = last || [x, y];
      for (const [k, alpha] of [[1, 0.25], [0.82, 0.5], [0.64, 1]]) {
        g.globalAlpha = alpha;
        g.lineWidth = size * k;
        g.beginPath();
        g.moveTo(a, b);
        g.lineTo(x + 0.1, y);
        g.stroke();
      }
      g.globalAlpha = 1;
      last = [x, y];
    };
    const squeegee = () => {
      const mine = ++run, w = canvas.width, h = canvas.height, size = h * 0.84;
      let start = 0, back = false;
      last = null;
      const frame = (t) => {
        if (mine !== run) return;
        start ||= t;
        const k = Math.min((t - start) / 2400, 1), second = k >= 0.5, u = second ? k * 2 - 1 : k * 2;
        const ease = u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) ** 2, x = -size + ease * (w + 2 * size);
        if (second && !back) { back = true; last = null; }
        stroke(second ? w - x : x, h * (second ? 0.74 : 0.27) + Math.sin(ease * 5) * h * 0.05, size);
        if (k < 1) requestAnimationFrame(frame);
        else { last = null; g.clearRect(0, 0, w, h); }
      };
      requestAnimationFrame(frame);
    };
    const show = async (n, delay = 350) => {
      current = (n + photos.length) % photos.length;
      const mine = ++run, img = photos[current];
      await img.decode().catch(() => {});
      if (mine !== run) return;
      if (wipes && img.naturalWidth) mist();
      photos.forEach((p, i) => {
        p.classList.toggle("vu", i === current);
        p.classList.toggle("passe", i !== current);
      });
      if (wipes) setTimeout(() => mine === run && squeegee(), delay);
    };
    if (photos.length > 1) {
      const { box: nodes, list } = arrows("Photo précédente", "Photo suivante");
      const timer = calm ? 0 : setInterval(() => {
        if (document.hidden) return;
        show(current + 1);
        if (current === 0) clearInterval(timer); // un seul tour, puis plus rien ne bouge seul
      }, 7500);
      list.forEach((b, i) => (b.onclick = () => { clearInterval(timer); show(current + (i ? 1 : -1)); }));
      box.append(nodes);
    }
    if (wipes) {
      canvas.addEventListener("pointermove", (e) => {
        const r = canvas.getBoundingClientRect();
        stroke(e.clientX - r.left, e.clientY - r.top, Math.max(80, canvas.width * 0.14));
      });
      canvas.addEventListener("pointerleave", () => (last = null));
      addEventListener("resize", () => width && box.clientWidth !== width && show(current));
      show(0, 800);
    }
  });

  /* Filtres par type de client, tirés de data-pour="Bureaux, Commerce" */
  const filterBar = (items, done) => {
    const names = (i) => (i.dataset.pour || "").split(",").map((x) => x.trim()).filter(Boolean);
    const groups = [...new Set(items.flatMap(names))];
    const filters = el("div", { className: "filtres" });
    if (groups.length < 2) return filters;
    filters.setAttribute("role", "group");
    filters.setAttribute("aria-label", "Vous êtes");
    ["Tout voir", ...groups].forEach((name, n) => {
      const b = el("button", { type: "button", textContent: name });
      b.setAttribute("aria-pressed", String(!n));
      b.onclick = () => {
        $$("button", filters).forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
        items.forEach((i) => (i.hidden = n > 0 && !names(i).includes(name)));
        done(!n);
      };
      filters.append(b);
    });
    return filters;
  };

  /* Mur d'offres filtrable */
  $$(".mur").forEach((wall) => {
    const bar = filterBar($$(":scope > li", wall), (all) => wall.classList.toggle("filtre", !all));
    if (bar.children.length) wall.before(el("div", { className: "rail-tete" }, bar));
  });

  /* Offre qui défile : flèches, et filtres tirés de data-pour="Bureaux, Commerce" */
  $$(".rail").forEach((rail) => {
    const items = $$(":scope > li", rail);
    const { box, list: [before, after] } = arrows("Précédent", "Suivant");
    const limits = () => {
      before.disabled = rail.scrollLeft < 8;
      after.disabled = rail.scrollLeft + rail.clientWidth > rail.scrollWidth - 8;
      box.hidden = before.disabled && after.disabled;
      box.style.visibility = box.hidden ? "hidden" : "";
    };
    const move = (way) => {
      const step = items.find((i) => !i.hidden).offsetWidth + 24;
      const count = Math.max(1, Math.floor(rail.clientWidth / step) - 1);
      rail.scrollBy({ left: way * step * count, behavior: calm ? "auto" : "smooth" });
    };
    before.onclick = () => move(-1);
    after.onclick = () => move(1);
    const filters = filterBar(items, () => { rail.scrollLeft = 0; limits(); });
    rail.before(el("div", { className: "rail-tete" }, filters, box));
    rail.addEventListener("scroll", limits, { passive: true });
    addEventListener("resize", limits);
    limits();
  });

  /* Fiches ouvertes sur place */
  $$("dialog.fiche").forEach((d) => {
    const b = closeButton();
    b.onclick = () => d.close();
    d.prepend(b);
    d.addEventListener("click", (e) => (e.target === d || e.target.closest("a[href]")) && d.close());
    $$(`a[href="#${d.id}"]`).forEach((a) =>
      a.addEventListener("click", (e) => { e.preventDefault(); d.showModal(); d.scrollTop = 0; }));
  });

  /* Actualités : data-montre="3" */
  $$(".actus[data-montre]").forEach((list) => {
    const rest = $$("li", list).slice(Number(list.dataset.montre) || 3);
    if (!rest.length) return;
    const label = `Voir les ${list.children.length} articles`;
    const b = el("button", { type: "button", className: "btn", textContent: label });
    const show = (on) => {
      rest.forEach((x) => (x.hidden = !on));
      b.textContent = on ? "Voir moins" : label;
      b.setAttribute("aria-expanded", String(on));
    };
    b.onclick = () => show(rest[0].hidden);
    show(false);
    list.after(b);
  });

  /* Formulaires. data-envoi="__API_URL__/api/contact" : envoi réel ; sinon démonstration, dite telle
     quelle. Les champs autres que nom et e-mail sont réunis dans le message. */
  const digits = (v) => v.replace(/\D/g, "");
  const status = (form) => {
    let p = $(".form-etat", form);
    if (!p) {
      p = el("p", { className: "form-etat" });
      p.setAttribute("role", "status");
      form.append(p);
    }
    return p;
  };
  const payload = (form) => {
    const out = { name: "", email: "", telephone: "", website: "" }, lines = new Map();
    let free = "";
    for (const [key, raw] of new FormData(form)) {
      const value = typeof raw === "string" ? raw.trim() : raw.name;
      if (!value) continue;
      if (key === "message") { free = value; continue; }
      if (key in out) { out[key] = value; if (key !== "telephone") continue; }
      lines.set(key, [...(lines.get(key) || []), value]);
    }
    const label = (k) => k.charAt(0).toUpperCase() + k.slice(1).replace(/[-_]/g, " ");
    out.message = [...[...lines].map(([k, v]) => `${label(k)} : ${v.join(", ")}`), free].filter(Boolean).join("\n");
    out.name ||= "Demande de rappel";
    return out;
  };
  const send = async (form) => {
    const say = status(form), url = form.dataset.envoi, button = $(".btn", form);
    if (!url) { say.textContent = "Démonstration : rien n'est envoyé."; return; }
    button.disabled = true;
    say.textContent = "Envoi en cours.";
    try {
      const r = await fetch(url, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload(form)),
      });
      if (!r.ok) throw new Error(String(r.status));
      form.reset();
      form.dispatchEvent(new Event("envoye"));
      say.textContent = form.dataset.merci || "Votre demande est bien envoyée.";
    } catch {
      say.textContent = "L'envoi n'a pas marché. Réessayez, ou appelez-nous.";
    }
    button.disabled = false;
  };
  $$('input[type="tel"]').forEach((i) => i.addEventListener("change", () => {
    if (/^0\d{9}$/.test(digits(i.value))) i.value = digits(i.value).replace(/(\d{2})(?=\d)/g, "$1 ");
  }));
  $$("form.form, form.form-rappel").forEach((form) => {
    if (form.classList.contains("etapes")) return;
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const tel = $('input[type="tel"]', form);
      if (form.classList.contains("form-rappel") && !/^(0\d{9}|33\d{9})$/.test(digits(tel.value))) {
        status(form).textContent = "Entrez un numéro à 10 chiffres.";
        tel.focus();
        return;
      }
      send(form);
    });
  });

  /* Demande en plusieurs étapes */
  $$("form.etapes").forEach((form) => {
    const steps = $$(":scope > fieldset", form);
    const final = $('button[type="submit"]', form) || el("button", { type: "submit", className: "btn", textContent: "Envoyer" });
    const label = final.textContent;
    const list = el("ol", { className: "progres" }, ...steps.map((s) =>
      el("li", { textContent: s.dataset.etape || $("legend", s)?.textContent || "" })));
    const back = el("button", { type: "button", className: "btn-ghost", textContent: "Retour" });
    form.noValidate = true;
    form.prepend(list);
    form.append(el("div", { className: "form-bas" }, back, final));
    const say = status(form);
    let step = 0;
    const go = (n, moved = true) => {
      step = n;
      steps.forEach((s, i) => (s.hidden = i !== n));
      [...list.children].forEach((li, i) => {
        li.classList.toggle("fait", i < n);
        if (i === n) li.setAttribute("aria-current", "step"); else li.removeAttribute("aria-current");
      });
      back.hidden = !n;
      final.textContent = n === steps.length - 1 ? label : "Continuer";
      say.textContent = "";
      if (moved && form.getBoundingClientRect().top < 70) {
        scrollTo({ top: scrollY + form.getBoundingClientRect().top - 90, behavior: calm ? "auto" : "smooth" });
      }
    };
    back.onclick = () => go(step - 1);
    form.addEventListener("envoye", () => go(0));
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const wrong = $$("input, select, textarea", steps[step]).find((i) => !i.checkValidity());
      if (wrong) { wrong.reportValidity(); return; }
      const choice = $(".choix[data-requis]", steps[step]);
      if (choice && !$(":checked", choice)) { say.textContent = "Choisissez au moins une ligne."; return; }
      if (step < steps.length - 1) go(step + 1); else send(form);
    });
    go(0, false);
  });

  /* Rappel discret : proposé une fois par visite sur ordinateur, à la demande sur téléphone.
     Il s'efface dès qu'un formulaire, le premier écran ou le pied de page est à l'écran. */
  const card = $(".rappel-discret");
  if (card) {
    const button = el("button", { type: "button", className: "btn rappel-bouton", textContent: card.dataset.bouton || "Être rappelé" });
    const close = closeButton(), busy = new Set();
    let seen = false, asked = false;
    try { seen = Boolean(sessionStorage.getItem("rappel")); } catch { /* stockage bloqué */ }
    const show = (on, byUser = false) => {
      asked = on && byUser;
      card.hidden = !on;
      button.hidden = on || busy.size > 0;
      if (byUser) $("input", card)?.focus({ preventScroll: true });
    };
    const done = () => {
      seen = true;
      try { sessionStorage.setItem("rappel", "1"); } catch { /* stockage bloqué */ }
      show(false);
    };
    card.prepend(close);
    card.after(button);
    close.onclick = done;
    button.onclick = () => show(true, true);
    $$('a[href="#rappel-discret"]').forEach((a) =>
      a.addEventListener("click", (e) => { e.preventDefault(); show(true, true); }));
    addEventListener("keydown", (e) => e.key === "Escape" && !card.hidden && done());
    show(false);
    const watch = new IntersectionObserver((entries) => {
      entries.forEach((e) => (e.isIntersecting ? busy.add(e.target) : busy.delete(e.target)));
      if (!card.hidden) { if (busy.size && !asked) show(false); } else button.hidden = busy.size > 0;
    }, { rootMargin: "0px 0px -12% 0px" });
    $$(".scene, .hero-vue, .hero-photo, .hero-split, .hero-type, .page-head, .form, .rappel, .site-footer").forEach((x) => watch.observe(x));
    const start = scrollY;
    addEventListener("scroll", () => {
      if (seen || busy.size || innerWidth < 900 || scrollY - start < innerHeight * 1.6) return;
      seen = true;
      show(true);
    }, { passive: true });
  }
})();
