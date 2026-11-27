/* eslint-disable -- VIVA: código do Precifica Viva trazido como está (app embutido); as telas serão reescritas em React. */
// Precifica Viva dentro do CRM: a mesma window.api do app de PC, falando com as rotas /api/v1/viva/precifica do CRM.
(function () {
  const BASE = "/api/v1/viva/precifica";
  async function call(path, opts) {
    const r = await fetch(BASE + path, Object.assign({ credentials: "same-origin", headers: { "Content-Type": "application/json" } }, opts || {}));
    if (r.status === 401) { (window.top || window).location.href = "/login?next=" + encodeURIComponent("/app/viva/orcamentos"); throw new Error("entre de novo"); }
    const j = await r.json().catch(() => null);
    if (!r.ok) throw new Error((j && j.error && j.error.message) || "erro " + r.status);
    return j && "data" in j ? j.data : j;
  }
  const post = (path, body) => call(path, { method: "POST", body: JSON.stringify(body) });
  const lerArquivo = (f) => new Promise((ok, err) => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.onerror = err; fr.readAsDataURL(f); });
  const escolher = (multi) => new Promise((res) => {
    const inp = document.createElement("input");
    inp.type = "file"; inp.accept = "image/*"; inp.multiple = !!multi;
    inp.onchange = async () => {
      const out = [];
      for (const f of inp.files) { try { out.push(await post("/images", { dataUrl: await lerArquivo(f), name: f.name })); } catch (e) { console.error(e); } }
      res(out);
    };
    inp.click();
  });
  const imgUrl = (id, kind) => `${BASE}/images/${id}${kind === "thumb" ? "?kind=thumb" : ""}`;

  // PDF: abre a proposta numa janela e usa "Salvar como PDF" do navegador.
  function imprimir(html) {
    html = html.replace(/src="img:([a-z0-9]+)"/gi, (m, id) => `src="${imgUrl(id)}"`)
               .replace(/url\(img:([a-z0-9]+)\)/gi, (m, id) => `url(${imgUrl(id)})`);
    if (!/<base /i.test(html)) html = html.replace(/<head>/i, '<head><base href="/viva/precifica/">');
    const w = window.open("", "_blank");
    if (!w) throw new Error("o navegador bloqueou a janela do PDF: permita pop-ups deste site");
    w.document.open(); w.document.write(html); w.document.close();
    const go = () => (w.document.fonts ? w.document.fonts.ready : Promise.resolve()).then(() => setTimeout(() => w.print(), 300));
    if (w.document.readyState === "complete") go(); else w.addEventListener("load", go);
    return { path: null, pages: 0 };
  }

  window.api = {
    isElectron: false,
    isWeb: true,
    load: () => call("/data"),
    save: (d) => call("/data", { method: "PUT", body: JSON.stringify(d) }).then(() => true),
    fetchRates: (source, branch) => call(`/rates/${encodeURIComponent(source)}?branch=${encodeURIComponent(branch || "")}`),
    pdf: async (html, name, opts) => imprimir(html, name, opts),
    pdfPages: async () => 0,
    cnpj: (c) => call("/cnpj/" + encodeURIComponent(String(c || "").replace(/[^0-9A-Za-z]/g, ""))),
    showFile: async () => {},
    openPath: async () => false,
    translate: (texts, from, to) => post("/translate", { texts, from, to }),
    addImages: (multi) => escolher(multi),
    importImages: async () => [],
    imageData: async (id, kind) => {
      try {
        const r = await fetch(imgUrl(id, kind), { credentials: "same-origin" });
        if (!r.ok) return null;
        return await lerArquivo(await r.blob());
      } catch (e) { return null; }
    },
    imageFromData: (dataUrl, name) => post("/images", { dataUrl, name }),
    pathForFile: () => null,
    saveFile: async (content, name) => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([content])); a.download = name; a.click(); return name; },
    openFile: (filters) => new Promise((res) => {
      const inp = document.createElement("input"); inp.type = "file";
      const ext = ((filters && filters[0] && filters[0].extensions) || []).map((e) => "." + e).join(",");
      if (ext) inp.accept = ext;
      inp.onchange = async () => { const f = inp.files[0]; res(f ? await f.text() : null); };
      inp.click();
    }),
    openDataFolder: async () => {},
    createShortcut: async () => false,
    openExternal: (url) => { if (/^(https:\/\/|mailto:)/.test(url)) window.open(url, "_blank", "noopener"); },
    version: async () => "web",
    win: () => {},
  };
})();
