// VIVA — a ponte do Precifica com o CRM. Carregado por último.
//
// 1. No cabeçalho do orçamento, o botão "Negócio no CRM": liga o orçamento a um
//    negócio (crm_leads) do CRM. Fica gravado no próprio orçamento (crmLeadId).
// 2. Ao marcar o orçamento como APROVADO, o negócio ligado é marcado como ganho
//    pela rota do próprio CRM (POST /api/v1/leads/:id/win), com todas as regras
//    dele. Com "cliente pela venda" ligado em Configurações › Atendimento, o
//    contato passa a contar como cliente. Depois oferece criar o roadmap.
//
// Só funciona dentro do CRM (a página tem a classe `em-crm`); aberto sozinho, o
// Precifica segue como era.
(function () {
  "use strict";
  var A = window.App;
  if (!A || !document.documentElement.classList.contains("em-crm")) return;
  var h = A.h;

  function topo(url) {
    try { (window.top || window).location.href = url; } catch (e) { window.location.href = url; }
  }

  async function api(caminho, opcoes) {
    var r = await fetch(caminho, Object.assign({ credentials: "same-origin", headers: { "Content-Type": "application/json" } }, opcoes || {}));
    var j = await r.json().catch(function () { return null; });
    if (!r.ok) throw new Error((j && j.error && j.error.message) || "erro " + r.status);
    return j && "data" in j ? j.data : j;
  }

  function atual() {
    if (!A.S || !A.S.data || A.S.view !== "edit" || !A.editor || !A.editor.cur) return null;
    return A.editor.cur();
  }

  // ── 1. escolher o negócio ────────────────────────────────────────────────
  async function escolherNegocio(p) {
    var corpo =
      '<div class="field"><label>Buscar pelo nome do negócio ou do contato</label><input class="input" id="crm-busca" autocomplete="off"></div>' +
      '<div id="crm-lista" class="rows" style="max-height:320px;overflow:auto;margin-top:8px"></div>' +
      (p.crmLeadId ? '<p class="hint">Ligado agora a: <b>' + h(p.crmLeadTitle || "negócio") + "</b></p>" : "");
    var botoes = [{ id: "no", label: "Fechar", cls: "is-quiet" }];
    if (p.crmLeadId) botoes.unshift({ id: "unlink", label: "Desligar", cls: "is-quiet" });
    var escolhido = null;
    var r = await A.modal("Negócio no CRM", corpo, botoes, {
      wide: true,
      onOpen: function (raiz, fechar) {
        var inp = raiz.querySelector("#crm-busca");
        var lista = raiz.querySelector("#crm-lista");
        var vez = 0;
        async function buscar() {
          var minha = ++vez;
          lista.innerHTML = '<p class="hint">Buscando…</p>';
          try {
            var itens = await api("/api/v1/viva/negocios?busca=" + encodeURIComponent(inp.value.trim()));
            if (minha !== vez) return;
            if (!itens.length) { lista.innerHTML = '<p class="hint">Nenhum negócio encontrado.</p>'; return; }
            lista.innerHTML = itens.map(function (n, i) {
              return '<button class="row" style="width:100%;text-align:left;display:flex;gap:10px;padding:8px 10px" data-i="' + i + '"><b>' + h(n.title) + '</b><span class="muted">' + h(n.contato ? n.contato.nome : "sem contato") + "</span></button>";
            }).join("");
            lista.querySelectorAll("[data-i]").forEach(function (b) {
              b.onclick = function () { escolhido = itens[Number(b.dataset.i)]; fechar({ id: "pick" }); };
            });
          } catch (e) {
            if (minha === vez) lista.innerHTML = '<p class="hint">Não foi possível buscar: ' + h(e.message) + "</p>";
          }
        }
        var espera;
        inp.addEventListener("input", function () { clearTimeout(espera); espera = setTimeout(buscar, 250); });
        buscar();
      },
    });
    if (r && r.id === "unlink") {
      p.crmLeadId = null; p.crmLeadTitle = ""; p.crmContactId = null;
      A.persist(); A.editor.rerenderForm(); A.toast("Orçamento desligado do negócio.");
      return;
    }
    if (!escolhido) return;
    p.crmLeadId = escolhido.id;
    p.crmLeadTitle = escolhido.title;
    p.crmContactId = escolhido.contato ? escolhido.contato.id : null;
    if (!p.clientName && !p.clientId && escolhido.contato && escolhido.contato.nome) p.clientName = escolhido.contato.nome;
    A.persist();
    A.editor.rerenderForm();
    A.toast("Ligado ao negócio " + escolhido.title + ".", "ok");
  }

  // O botão entra no cabeçalho a cada vez que o editor o redesenha.
  function porBotao() {
    var head = document.getElementById("ed-head");
    var p = atual();
    if (!head || !p || p.isTemplate || head.querySelector("[data-crm-negocio]")) return;
    var b = document.createElement("button");
    b.className = "ff-btn is-small" + (p.crmLeadId ? " is-on" : "");
    b.setAttribute("data-crm-negocio", "");
    b.title = p.crmLeadId ? "Ligado ao negócio do CRM: " + (p.crmLeadTitle || "") : "Ligar este orçamento a um negócio do CRM";
    var rotulo = document.createElement("span");
    rotulo.textContent = p.crmLeadId ? "No CRM: " + (p.crmLeadTitle || "ligado") : "Ligar ao negócio do CRM";
    rotulo.style.cssText = "display:block;max-width:180px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap";
    b.appendChild(rotulo);
    b.style.flex = "none";
    b.onclick = function () { escolherNegocio(p); };
    var status = head.querySelector(".status-btn");
    head.insertBefore(b, status || null);
  }
  new MutationObserver(porBotao).observe(document.body, { childList: true, subtree: true });

  // ── 3. trazer a pasta do app de PC (dados + imagens) ─────────────────────
  // O "Importar backup" traz só o JSON; as imagens (logo, fotos de trabalhos)
  // ficam na pasta do app. Aqui a pessoa escolhe a PASTA DOS DADOS inteira
  // (no app de PC: Ajustes › Abrir pasta dos dados) e tudo sobe junto, com as
  // imagens mantendo o id que os orçamentos já citam.
  function lerComoDataUrl(f) {
    return new Promise(function (ok, erro) { var fr = new FileReader(); fr.onload = function () { ok(fr.result); }; fr.onerror = erro; fr.readAsDataURL(f); });
  }
  async function importarPasta() {
    var inp = document.createElement("input");
    inp.type = "file"; inp.multiple = true; inp.setAttribute("webkitdirectory", "");
    var arquivos = await new Promise(function (ok) { inp.onchange = function () { ok(Array.from(inp.files || [])); }; inp.click(); });
    if (!arquivos.length) return;
    var jsons = arquivos.filter(function (f) { return /\.json$/i.test(f.name) && !/backups?\//i.test(f.webkitRelativePath || ""); });
    var principal = jsons.find(function (f) { return /^dados\.json$/i.test(f.name); }) || jsons[0];
    if (!principal) { A.toast("Não achei o dados.json nesta pasta.", "err"); return; }
    var nd;
    try { nd = JSON.parse(await principal.text()); } catch (e) { A.toast("O dados.json desta pasta não abriu.", "err"); return; }
    if (!nd || !nd.settings || !Array.isArray(nd.proposals)) { A.toast("Esta pasta não é do Precifica Viva.", "err"); return; }
    var imagens = arquivos.filter(function (f) { return /^[a-z0-9]{8,40}\.(png|jpe?g|webp|gif)$/i.test(f.name); });
    var ok = await A.confirm("Trazer a pasta do app de PC?",
      "Ela tem " + nd.proposals.length + " propostas, " + (nd.clients || []).length + " clientes e " + imagens.length +
      " imagens. O que está aqui agora será trocado (o CRM guarda uma cópia do dia).", "Importar", true);
    if (!ok) return;
    var falhas = 0;
    for (var i = 0; i < imagens.length; i++) {
      var f = imagens[i];
      if (i % 5 === 0) A.toast("Enviando imagens: " + (i + 1) + " de " + imagens.length + "…");
      try {
        await api("/api/v1/viva/precifica/images", { method: "POST", body: JSON.stringify({ dataUrl: await lerComoDataUrl(f), name: f.name, id: f.name.replace(/\.[^.]+$/, "") }) });
      } catch (e) { falhas++; }
    }
    A.checkpoint(); A.S.data = A.boot.normalize(nd); A.persist(true); A.go("home");
    A.toast(falhas ? "Importado, mas " + falhas + " imagem(ns) não subiram." : "Pasta importada: dados e imagens.", falhas ? "err" : "ok");
  }
  function porBotaoDaPasta() {
    var exp = document.querySelector('[data-act="import"]');
    if (!exp || exp.parentNode.querySelector("[data-crm-pasta]")) return;
    var b = document.createElement("button");
    b.className = "ff-btn"; b.setAttribute("data-crm-pasta", "");
    b.textContent = "Importar a pasta do app de PC";
    b.onclick = function (ev) { ev.preventDefault(); ev.stopPropagation(); importarPasta(); };
    exp.parentNode.insertBefore(b, exp.nextSibling);
    // O app de PC tem "Abrir pasta dos dados"; aqui no CRM ele não faz nada.
    var pasta = exp.parentNode.querySelector('[data-act="data-folder"]');
    if (pasta) pasta.style.display = "none";
  }
  new MutationObserver(porBotaoDaPasta).observe(document.body, { childList: true, subtree: true });

  // ── 2. aprovado → negócio ganho → roadmap ─────────────────────────────────
  var original = A.setStatus;
  if (typeof original === "function") {
    A.setStatus = async function (p, st, prev) {
      await original.apply(this, arguments);
      if (st !== "won" || prev === "won" || p.status !== "won" || !p.crmLeadId) return;
      try {
        await api("/api/v1/leads/" + encodeURIComponent(p.crmLeadId) + "/win", {
          method: "POST",
          body: JSON.stringify({ won_reason: "Orçamento " + (p.number || "") + " aprovado" }),
        });
        p.crmWonAt = Date.now();
        A.persist();
        // Já tem roadmap? Então o atalho abre o que existe em vez de oferecer outro.
        var existente = null;
        try {
          var lista = await api("/api/v1/viva/roadmaps");
          existente = (lista || []).find(function (r) { return r.lead_id === p.crmLeadId; }) || null;
        } catch (e) { existente = null; }
        A.toast("Negócio marcado como ganho no CRM.", "ok", existente
          ? { label: "Abrir o roadmap", run: function () { topo("/app/viva/roadmaps/" + existente.id); } }
          : { label: "Criar o roadmap", run: function () {
              topo("/app/viva/roadmaps?negocio=" + encodeURIComponent(p.crmLeadId) + "&titulo=" + encodeURIComponent(p.crmLeadTitle || ""));
            } });
      } catch (e) {
        A.toast("O orçamento foi aprovado, mas o negócio no CRM não mudou: " + e.message, "err");
      }
    };
  }
})();
