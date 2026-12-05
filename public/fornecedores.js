const uf = document.querySelector('#uf');
const municipio = document.querySelector('#municipioId');
const statusMunicipios = document.querySelector('#municipios-status');
const tentarNovamente = document.querySelector('#municipios-retry');
const filtroUf = document.querySelector('#filtro-uf');
let carregamento;

async function carregarMunicipios() {
  carregamento?.abort();
  const requisicao = new AbortController();
  carregamento = requisicao;

  const sigla = uf.value;
  municipio.disabled = true;
  municipio.required = false;
  municipio.classList.remove('is-invalid');
  municipio.setAttribute('aria-invalid', 'false');
  municipio.replaceChildren(new Option(sigla ? 'Carregando municípios…' : 'Selecione a UF primeiro', ''));
  statusMunicipios.textContent = '';
  tentarNovamente.hidden = true;

  if (!sigla) return;

  try {
    const resposta = await fetch('/fornecedores/municipios?uf=' + encodeURIComponent(sigla), { signal: requisicao.signal });
    if (!resposta.ok) throw new Error('Falha ao consultar municípios');
    const municipios = await resposta.json();
    if (requisicao.signal.aborted) return;

    municipio.options[0].text = municipios.length ? 'Selecione o município' : 'Nenhum município disponível';
    for (const item of municipios) municipio.add(new Option(item.nome, String(item.id)));
    municipio.disabled = municipios.length === 0;
    municipio.required = municipios.length > 0;
  } catch {
    if (requisicao.signal.aborted) return;
    municipio.options[0].text = 'Municípios indisponíveis';
    statusMunicipios.textContent = 'Falha ao carregar os municípios.';
    tentarNovamente.hidden = false;
  }
}

uf?.addEventListener('change', carregarMunicipios);
tentarNovamente?.addEventListener('click', carregarMunicipios);
filtroUf?.addEventListener('change', () => filtroUf.form.requestSubmit());
