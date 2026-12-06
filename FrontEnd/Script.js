document.addEventListener('DOMContentLoaded', () => {
    const navItems = document.querySelectorAll('.nav-item');
    const tabSections = document.querySelectorAll('.tab-section');
    const pageTitle = document.getElementById('pageTitle');
    const pageSubtitle = document.getElementById('pageSubtitle');

    const headersInfo = {
        servicos: {
            title: 'Nossas especialidades',
            sub: 'Crie ou altere os serviços prestados pelo salão.'
        },
        funcionarios: {
            title: 'Equipe de Profissionais',
            sub: 'Adicione novos especialistas ou remova colaboradores.'
        },
        promocoes: {
            title: 'Campanhas & Promoções',
            sub: 'Crie descontos especiais para atrair clientes.'
        },
        agendamentos: {
            title: 'Horas Marcadas',
            sub: 'Acompanhe a agenda e cancele horários quando necessário.'
        }
    };

    navItems.forEach(btn => {
        btn.addEventListener('click', () => {
            navItems.forEach(b => b.classList.remove('active'));
            tabSections.forEach(s => s.classList.remove('active'));

            btn.classList.add('active');
            const tab = btn.dataset.tab;
            document.getElementById(`tab-${tab}`).classList.add('active');

            if (headersInfo[tab]) {
                pageTitle.textContent = headersInfo[tab].title;
                pageSubtitle.textContent = headersInfo[tab].sub;
            }
        });
    });

    if (document.getElementById('gridServicos')) {
        carregarServicos();
        carregarProfissionais();
        carregarPromocoes();
        carregarAgendamentos();
    }

    const formServico = document.getElementById('formServico');
    if (formServico) {
        formServico.addEventListener('submit', async (e) => {
            e.preventDefault();
            const payload = {
                id: document.getElementById('servicoId').value,
                nome: document.getElementById('servicoNome').value,
                preco: document.getElementById('servicoPreco').value,
                icone: document.getElementById('servicoIcone').value,
                descricao: document.getElementById('servicoDescricao').value
            };

            const res = await fetch('api/AdminAPI.php?action=salvar_servico', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const json = await res.json();
            if (json.status === 'success') {
                fecharModalServico();
                carregarServicos();
            } else {
                alert(json.message);
            }
        });
    }

    const formFuncionario = document.getElementById('formFuncionario');
    if (formFuncionario) {
        formFuncionario.addEventListener('submit', async (e) => {
            e.preventDefault();
            const payload = {
                nome: document.getElementById('profNome').value,
                telefone: document.getElementById('profTelefone').value,
                email: document.getElementById('profEmail').value,
                especialidade: document.getElementById('profEspecialidade').value
            };

            const res = await fetch('api/AdminAPI.php?action=adicionar_profissional', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const json = await res.json();
            if (json.status === 'success') {
                formFuncionario.reset();
                carregarProfissionais();
            } else {
                alert(json.message);
            }
        });
    }

    const formPromocao = document.getElementById('formPromocao');
    if (formPromocao) {
        formPromocao.addEventListener('submit', async (e) => {
            e.preventDefault();
            const payload = {
                titulo: document.getElementById('promoTitulo').value,
                desconto: document.getElementById('promoDesconto').value,
                validade: document.getElementById('promoValidade').value,
                descricao: document.getElementById('promoDescricao').value
            };

            const res = await fetch('api/AdminAPI.php?action=adicionar_promocao', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const json = await res.json();
            if (json.status === 'success') {
                formPromocao.reset();
                carregarPromocoes();
            } else {
                alert(json.message);
            }
        });
    }

    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = document.getElementById('email').value;
            const senha = document.getElementById('senha').value;

            const res = await fetch('api/Login.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, senha })
            });
            const result = await res.json();
            if (result.status === 'success') {
                window.location.href = 'Index.html';
            } else {
                alert(result.message);
            }
        });
    }
});

async function carregarServicos() {
    const res = await fetch('api/AdminAPI.php?action=listar_servicos');
    const json = await res.json();
    const grid = document.getElementById('gridServicos');
    grid.innerHTML = '';

    (json.data || []).forEach(s => {
        const card = document.createElement('div');
        card.className = 'service-card';
        card.innerHTML = `
            <div class="service-top">
                <div class="service-icon"><i class="fa-solid ${s.icone || 'fa-sparkles'}"></i></div>
                <div class="service-info">
                    <h3>${s.nome}</h3>
                    <p>${s.descrição}</p>
                </div>
            </div>
            <div class="service-footer">
                <span class="price-tag">R$ ${parseFloat(s.preço).toFixed(2).replace('.', ',')}</span>
                <button class="btn-secondary" onclick='abrirModalServico(${JSON.stringify(s)})'>
                    <i class="fa-solid fa-pen"></i> Alterar
                </button>
            </div>
        `;
        grid.appendChild(card);
    });
}

function abrirModalServico(servico = null) {
    const modal = document.getElementById('modalServico');
    document.getElementById('modalServicoTitulo').textContent = servico ? 'Alterar Serviço' : 'Adicionar Serviço';
    document.getElementById('servicoId').value = servico ? servico.id : '';
    document.getElementById('servicoNome').value = servico ? servico.nome : '';
    document.getElementById('servicoPreco').value = servico ? servico.preço : '';
    document.getElementById('servicoIcone').value = servico ? servico.icone : 'fa-scissors';
    document.getElementById('servicoDescricao').value = servico ? servico.descrição : '';
    modal.classList.add('open');
}

function fecharModalServico() {
    document.getElementById('modalServico').classList.remove('open');
}

async function carregarProfissionais() {
    const res = await fetch('api/AdminAPI.php?action=listar_profissionais');
    const json = await res.json();
    const grid = document.getElementById('gridProfissionais');
    grid.innerHTML = '';

    (json.data || []).forEach(p => {
        const card = document.createElement('div');
        card.className = 'team-card';
        card.innerHTML = `
            <div class="team-card-header">
                <div>
                    <h4>${p.nome}</h4>
                    <div class="specialty">${p.especialidade}</div>
                </div>
                <button class="btn-trash" title="Remover profissional" onclick="removerProfissional(${p.id})">
                    <i class="fa-regular fa-trash-can"></i>
                </button>
            </div>
            <div class="team-card-footer">
                <span>${p.telefone || ''}</span>
                <div class="avatar-circle"><i class="fa-regular fa-user"></i></div>
            </div>
        `;
        grid.appendChild(card);
    });
}

async function removerProfissional(id) {
    if (!confirm('Deseja realmente remover este profissional?')) return;
    await fetch('api/AdminAPI.php?action=remover_profissional', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
    });
    carregarProfissionais();
}

async function carregarPromocoes() {
    const res = await fetch('api/AdminAPI.php?action=listar_promocoes');
    const json = await res.json();
    const grid = document.getElementById('gridPromocoes');
    grid.innerHTML = '';

    (json.data || []).forEach(promo => {
        const card = document.createElement('div');
        card.className = 'promo-card';
        card.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:start;">
                <span class="discount-badge">${promo.desconto_percentual}% OFF</span>
                <button class="btn-danger-sm" onclick="removerPromocao(${promo.id})">
                    <i class="fa-solid fa-trash"></i> Remover
                </button>
            </div>
            <h3 style="margin-bottom:6px;">${promo.titulo}</h3>
            <p style="font-size:0.9rem; color:var(--muted-text); margin-bottom:12px;">${promo.descricao}</p>
            <small style="color:var(--primary-magenta); font-weight:600;">
                <i class="fa-regular fa-clock"></i> Válido até: ${promo.validade}
            </small>
        `;
        grid.appendChild(card);
    });
}

async function removerPromocao(id) {
    if (!confirm('Remover esta promoção?')) return;
    await fetch('api/AdminAPI.php?action=remover_promocao', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
    });
    carregarPromocoes();
}

async function carregarAgendamentos() {
    const res = await fetch('api/AdminAPI.php?action=listar_agendamentos');
    const json = await res.json();
    const tbody = document.getElementById('tabelaAgendamentos');
    tbody.innerHTML = '';

    const lista = json.data || [];
    if (lista.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; color:var(--muted-text);">Nenhum agendamento encontrado.</td></tr>`;
        return;
    }

    lista.forEach(ag => {
        const tr = document.createElement('tr');
        const podeCancelar = ag.status !== 'Cancelado' && ag.status !== 'Concluido';
        tr.innerHTML = `
            <td><strong>${ag.cliente}</strong></td>
            <td>${ag.servico}</td>
            <td>${ag.profissional}</td>
            <td>${ag.data_de_agendamento}</td>
            <td>${ag.tempo_de_agendamento}</td>
            <td><span class="status-pill status-${ag.status}">${ag.status}</span></td>
            <td>
                ${podeCancelar
                    ? `<button class="btn-danger-sm" onclick="cancelarAgendamento(${ag.id})">Cancelar Horário</button>`
                    : `<span style="color:var(--muted-text); font-size:0.82rem;">—</span>`
                }
            </td>
        `;
        tbody.appendChild(tr);
    });
}

async function cancelarAgendamento(id) {
    if (!confirm('Confirmar o cancelamento deste horário marcado?')) return;
    await fetch('api/AdminAPI.php?action=cancelar_agendamento', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
    });
    carregarAgendamentos();
}
