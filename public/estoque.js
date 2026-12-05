const itens = document.querySelector('#itens');
const modelo = document.querySelector('#novo-item');
const adicionar = document.querySelector('#adicionar-item');

if (itens && modelo && adicionar) {
  let proximoIndice = itens.children.length;

  function atualizarBotoes() {
    for (const botao of itens.querySelectorAll('[data-remover]')) {
      botao.disabled = itens.children.length === 1;
    }
  }

  adicionar.addEventListener('click', () => {
    const linha = modelo.content.cloneNode(true);
    for (const campo of linha.querySelectorAll('select, input')) {
      const id = campo.name + proximoIndice;
      campo.closest('label').htmlFor = id;
      campo.id = id;
    }
    proximoIndice += 1;
    itens.append(linha);
    itens.lastElementChild.querySelector('select').focus();
    atualizarBotoes();
  });

  itens.addEventListener('click', (evento) => {
    const botao = evento.target.closest('[data-remover]');
    if (!botao || itens.children.length === 1) return;
    const linha = botao.closest('[data-item]');
    const vizinha = linha.nextElementSibling || linha.previousElementSibling;
    linha.remove();
    vizinha.querySelector('select').focus();
    atualizarBotoes();
  });

  atualizarBotoes();
}
