// VIVA — sincroniza o Precifica com a página do CRM que o embute: tema
// claro/escuro e a cor de destaque em uso. Sem CRM em volta (aberto direto), fica
// com os valores do crm-tema.css.
(function () {
  var pai;
  try { pai = window.parent !== window ? window.parent.document : null; } catch (e) { pai = null; }
  if (!pai) return;
  var raiz = document.documentElement;
  raiz.classList.add("em-crm");
  function copiar() {
    var tema = pai.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
    raiz.setAttribute("data-theme", tema);
    var cs = window.parent.getComputedStyle(pai.documentElement);
    var acc = (cs.getPropertyValue("--color-accent") || "").trim();
    var fg = (cs.getPropertyValue("--color-accent-fg") || "").trim();
    if (acc) { raiz.style.setProperty("--accent", acc); raiz.style.setProperty("--accent-soft", "color-mix(in srgb, " + acc + " 14%, transparent)"); }
    if (fg) raiz.style.setProperty("--accent-ink", fg);
  }
  copiar();
  new MutationObserver(copiar).observe(pai.documentElement, { attributes: true, attributeFilter: ["data-theme", "style", "class"] });
})();
