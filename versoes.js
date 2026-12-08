// Versões automáticas dos apps (Chiaro Apps e Dev Apps)
// Cada <a class="baixar" data-repo="dono/repo" data-arquivo="regex"> pergunta ao GitHub
// qual é a última release e troca o link, a versão e o tamanho na hora.
// Se o GitHub não responder (sem internet, limite de 60 consultas/hora por rede),
// fica o link que já está escrito no HTML. A resposta fica guardada por 1 hora no navegador.

(() => {
  const CACHE_MS = 60 * 60 * 1000;

  const tamanho = (bytes) => {
    const mb = bytes / 1048576;
    if (mb < 1) return `${Math.round(bytes / 1024)} KB`;
    return `${(mb < 10 ? mb.toFixed(1) : Math.round(mb).toString()).replace('.', ',')} MB`;
  };

  const ler = (chave) => {
    try {
      const salvo = JSON.parse(localStorage.getItem(chave));
      if (salvo && Date.now() - salvo.em < CACHE_MS) return salvo.dados;
    } catch (e) {}
    return null;
  };
  const guardar = (chave, dados) => {
    try { localStorage.setItem(chave, JSON.stringify({ em: Date.now(), dados })); } catch (e) {}
  };

  const ultimaRelease = async (repo) => {
    const chave = `release:${repo}`;
    const salvo = ler(chave);
    if (salvo) return salvo;
    const r = await fetch(`https://api.github.com/repos/${repo}/releases/latest`, { headers: { Accept: 'application/vnd.github+json' } });
    if (!r.ok) throw new Error(`GitHub ${r.status}`);
    const json = await r.json();
    const dados = { tag: json.tag_name, assets: json.assets.map((a) => ({ nome: a.name, url: a.browser_download_url, bytes: a.size })) };
    guardar(chave, dados);
    return dados;
  };

  document.querySelectorAll('a.baixar[data-repo]').forEach(async (link) => {
    try {
      const rel = await ultimaRelease(link.dataset.repo);
      const padrao = new RegExp(link.dataset.arquivo, 'i');
      const asset = rel.assets.find((a) => padrao.test(a.nome));
      if (!asset) return;

      link.href = asset.url;
      const ext = asset.nome.slice(asset.nome.lastIndexOf('.'));
      const small = link.querySelector('small');
      if (small) small.textContent = `${ext} · ${tamanho(asset.bytes)}`;

      const app = link.closest('.app');
      const versao = app && app.querySelector('.versao');
      if (versao) versao.textContent = versao.textContent.replace(/^v[^\s·]+/, rel.tag.startsWith('v') ? rel.tag : `v${rel.tag}`);
      if (app) app.querySelectorAll('[data-nome-arquivo]').forEach((el) => { el.textContent = asset.nome; });
    } catch (e) {
      // Fica o link escrito no HTML
    }
  });
})();
