document.addEventListener("DOMContentLoaded", () => {
  // 🔗 Conexão Supabase
  const SUPABASE_URL = "https://fzkcpgciszyaqvkvnxov.supabase.co";
  const SUPABASE_KEY = "sb_publishable_58cWsgRgoPF80TvZz2Ioow_67qa3ypd";
  const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

  // Referências DOM
  const clienteForm = document.getElementById("clienteForm");
  const clientesTabela = document.getElementById("clientesTabela");

  const produtoForm = document.getElementById("produtoForm");
  const produtosTabela = document.getElementById("produtosTabela");

  const pedidoForm = document.getElementById("pedidoForm");
  const clienteSelect = document.getElementById("clienteSelect");
  const produtoSelect = document.getElementById("produtoSelect");
  const pedidosTabela = document.getElementById("pedidosTabela");
  const historicoTabela = document.getElementById("historicoTabela");
  const faturamentoMensal = document.getElementById("faturamentoMensal");

  const tabelaFaturamento = document.getElementById("tabelaFaturamento");
  const faturamentoAno = document.getElementById("faturamentoAno");
  const pedidosAno = document.getElementById("pedidosAno");

  let clientesCache = [];
  let produtosCache = [];
  let pedidosCache = [];

  // ---------- Abas ----------
  const tabBtns = document.querySelectorAll(".tab-btn");
  const telas = document.querySelectorAll(".tela");
  tabBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      tabBtns.forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      const telaAlvo = btn.getAttribute("data-tela");
      telas.forEach(t => t.classList.remove("active"));
      document.getElementById(telaAlvo).classList.add("active");
    });
  });

  // ---------- CLIENTES ----------
  async function carregarClientes() {
    const { data, error } = await supabaseClient.from("clientes").select("*").order("nome");
    if (error) return console.error(error);
    clientesTabela.innerHTML = "";
    clienteSelect.innerHTML = "<option value=''>Selecione</option>";
    clientesCache = data;
    data.forEach(c => {
      clientesTabela.innerHTML += `<tr><td>${c.nome}</td><td>${c.telefone||'-'}</td><td>${c.endereco||'-'}</td></tr>`;
      clienteSelect.innerHTML += `<option value="${c.id}">${c.nome}</option>`;
    });
  }

  clienteForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const nome = document.getElementById("nome").value;
    const telefone = document.getElementById("telefone").value;
    const endereco = document.getElementById("endereco").value;
    await supabaseClient.from("clientes").insert([{ nome, telefone, endereco }]);
    clienteForm.reset();
    carregarClientes();
  });

  // ---------- PRODUTOS ----------
  async function carregarProdutos() {
    const { data, error } = await supabaseClient.from("produtos").select("*").order("nome");
    if (error) return console.error(error);
    produtosTabela.innerHTML = "";
    produtoSelect.innerHTML = "<option value=''>Selecione</option>";
    produtosCache = data;
    data.forEach(p => {
      produtosTabela.innerHTML += `<tr><td>${p.nome}</td><td>${p.preco}</td></tr>`;
      produtoSelect.innerHTML += `<option value="${p.id}">${p.nome}</option>`;
    });
  }

  produtoForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const nome = document.getElementById("nomeProduto").value;
    const preco = parseFloat(document.getElementById("precoProduto").value);
    await supabaseClient.from("produtos").insert([{ nome, preco }]);
    produtoForm.reset();
    carregarProdutos();
  });

  // ---------- PEDIDOS ----------
  async function carregarPedidos() {
    const { data, error } = await supabaseClient.from("pedidos").select("*").order("data_entrega");
    if (error) return console.error(error);
    pedidosTabela.innerHTML = "";
    historicoTabela.innerHTML = "";
    pedidosCache = data;

    let faturamento = 0;
    const mesAtual = new Date().getMonth() + 1;

    data.forEach(p => {
      const cliente = clientesCache.find(c => c.id === p.cliente_id);
      const produto = produtosCache.find(pr => pr.id === p.produto_id);
      const entregue = p.status.toLowerCase() === "entregue";

      // Pendentes
      if (p.status.toLowerCase() === "pendente") {
        pedidosTabela.innerHTML += `<tr>
          <td>${cliente ? cliente.nome : '-'}</td>
          <td>${produto ? produto.nome : '-'}</td>
          <td>${p.data_entrega || '-'}</td>
          <td>${p.valor_total || '-'}</td>
          <td>${p.status || '-'}</td>
          <td>
            <button onclick="marcarEntregue('${p.id}')">Entregar</button>
            <button onclick="cancelarPedido('${p.id}')">Cancelar</button>
          </td>
        </tr>`;
      }

      // Histórico
      historicoTabela.innerHTML += `<tr>
        <td>${cliente ? cliente.nome : '-'}</td>
        <td>${produto ? produto.nome : '-'}</td>
        <td>${p.data_entrega || '-'}</td>
        <td>${p.valor_total || '-'}</td>
        <td>${p.status || '-'}</td>
      </tr>`;

      // Faturamento do mês
      const dataEntrega = new Date(p.data_entrega);
      if (entregue && (dataEntrega.getMonth() + 1) === mesAtual) {
        faturamento += parseFloat(p.valor_total) || 0;
      }
    });

    faturamentoMensal.innerText = faturamento.toFixed(2);
  }

  pedidoForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const cliente_id = clienteSelect.value;
    const produto_id = produtoSelect.value;
    const data_entrega = document.getElementById("dataEntrega").value;
    const valor_total = parseFloat(document.getElementById("valorTotal").value);
    const status = "Pendente";
    await supabaseClient.from("pedidos").insert([{ cliente_id, produto_id, data_entrega, valor_total, status }]);
    pedidoForm.reset();
    carregarPedidos();
  });

  // ---------- Marcar como entregue ----------
  window.marcarEntregue = async function(id) {
    await supabaseClient.from("pedidos").update({ status: "Entregue" }).eq("id", id);
    carregarPedidos();
    carregarFaturamento();
  }

  // ---------- Cancelar pedido ----------
  window.cancelarPedido = async function(id) {
    if (confirm("Tem certeza que deseja cancelar este pedido?")) {
      await supabaseClient.from("pedidos").update({ status: "Cancelado" }).eq("id", id);
      carregarPedidos();
      carregarFaturamento();
    }
  }

  // ---------- FATURAMENTO POR MÊS ----------
  async function carregarFaturamento() {
    const { data, error } = await supabaseClient.from("pedidos").select("*").eq("status", "Entregue");
    if (error) return console.error(error);

    // Inicializa meses
    const meses = [
      "Janeiro","Fevereiro","Março","Abril","Maio","Junho",
      "Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"
    ];

    let resumo = Array(12).fill().map(() => ({ total: 0, pedidos: 0 }));

    data.forEach(p => {
      const dataEntrega = new Date(p.data_entrega);
      const mes = dataEntrega.getMonth(); // 0 = Jan
      resumo[mes].total += parseFloat(p.valor_total) || 0;
      resumo[mes].pedidos += 1;
    });

    // Montar tabela
    tabelaFaturamento.innerHTML = "";
    let totalAno = 0, totalPedidos = 0;

    resumo.forEach((mes, i) => {
      if (mes.pedidos > 0) {
        tabelaFaturamento.innerHTML += `
          <tr>
            <td>${meses[i]}</td>
            <td>${mes.total.toFixed(2)}</td>
            <td>${mes.pedidos}</td>
          </tr>`;
        totalAno += mes.total;
        totalPedidos += mes.pedidos;
      }
    });

    faturamentoAno.innerText = totalAno.toFixed(2);
    pedidosAno.innerText = totalPedidos;
  }

  // ---------- Inicializar ----------
  carregarClientes();
  carregarProdutos();
  carregarPedidos();
  carregarFaturamento();
});

