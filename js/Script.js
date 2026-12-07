async function apiCall(action, payload = null) {
    try {
        const options = payload
            ? {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            }
            : { method: 'GET' };

        const response = await fetch(`api/AdminAPI.php?action=${encodeURIComponent(action)}`, options);
        const text = await response.text();
        return JSON.parse(text);
    } catch (e) {
        console.error(`Erro na ação "${action}":`, e);
        return { status: 'error', data: [], message: e.message };
    }
}

let servicosCache = [];
let profissionaisCache = [];
let agendamentosCache = [];

function esc(valor) {
    return String(valor ?? '').replace(/[&<>"']/g, c => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
}

function formatarData(iso) {
    const [a, m, d] = String(iso || '').split('-');
    return a && m && d ? `${d}/${m}/${a}` : (iso || '');
}

function dataDeHoje() {
    return new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
function renderChecksServicos(containerId, selecionados = null) {
    const box = document.getElementById(containerId);
    if (!box) return;
    const marcados = selecionados ?? Array.from(box.querySelectorAll('input:checked')).map(i => Number(i.value));

    if (servicosCache.length === 0) {
        box.innerHTML = '<span class="check-empty">Cadastre um serviço primeiro.</span>';
        return;
    }
    box.innerHTML = servicosCache.map(s => `
        <label class="check-item">
            <input type="checkbox" value="${s.id}" ${marcados.includes(Number(s.id)) ? 'checked' : ''}>
            ${esc(s.nome)}
        </label>
    `).join('');
}

function idsMarcados(containerId) {
    return Array.from(document.querySelectorAll(`#${containerId} input:checked`)).map(i => Number(i.value));
}

document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('form').forEach(form => {
        form.addEventListener('submit', (e) => {
            if (form.dataset.enviando === '1') {
                e.preventDefault();
                e.stopImmediatePropagation();
                return;
            }
            form.dataset.enviando = '1';
            setTimeout(() => { delete form.dataset.enviando; }, 1500);
        });
    });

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
            sub: 'Marque, altere, cancele ou remova horários. Cada serviço só aceita profissionais habilitados.'
        }
    };

    navItems.forEach(btn => {
        btn.addEventListener('click', () => {
            navItems.forEach(b => b.classList.remove('active'));
            tabSections.forEach(s => s.classList.remove('active'));

            btn.classList.add('active');
            const tab = btn.dataset.tab;
            const targetSection = document.getElementById(`tab-${tab}`);
            if (targetSection) targetSection.classList.add('active');

            if (pageTitle && headersInfo[tab]) {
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
            const json = await apiCall('salvar_servico', {
                id: document.getElementById('servicoId').value,
                nome: document.getElementById('servicoNome').value,
                preco: document.getElementById('servicoPreco').value,
                icone: document.getElementById('servicoIcone').value,
                descricao: document.getElementById('servicoDescricao').value
            });
            if (json.status === 'success') {
                fecharModalServico();
                carregarServicos();
                carregarProfissionais();
                carregarAgendamentos();
            } else {
                alert(json.message);
            }
        });
    }

    const formFuncionario = document.getElementById('formFuncionario');
    if (formFuncionario) {
        formFuncionario.addEventListener('submit', async (e) => {
            e.preventDefault();
            const json = await apiCall('adicionar_profissional', {
                nome: document.getElementById('profNome').value,
                telefone: document.getElementById('profTelefone').value,
                email: document.getElementById('profEmail').value,
                especialidade: document.getElementById('profEspecialidade').value,
                servicos: idsMarcados('profServicosChecks')
            });
            if (json.status === 'success') {
                formFuncionario.reset();
                carregarProfissionais();
            } else {
                alert(json.message);
            }
        });
    }

    const formProfServicos = document.getElementById('formProfServicos');
    if (formProfServicos) {
        formProfServicos.addEventListener('submit', async (e) => {
            e.preventDefault();
            const json = await apiCall('atualizar_servicos_profissional', {
                id: document.getElementById('profServicosId').value,
                servicos: idsMarcados('profServicosEditChecks')
            });
            if (json.status === 'success') {
                fecharModalProfServicos();
                carregarProfissionais();
            } else {
                alert(json.message);
            }
        });
    }

    const agServico = document.getElementById('agServico');
    if (agServico) {
        agServico.addEventListener('change', () => {
            atualizarProfissionaisDoAgendamento(document.getElementById('agProfissional').value);
        });
    }

    const formAgendamento = document.getElementById('formAgendamento');
    if (formAgendamento) {
        formAgendamento.addEventListener('submit', async (e) => {
            e.preventDefault();
            if (!document.getElementById('agProfissional').value) {
                alert('Escolha um profissional habilitado para o serviço.');
                return;
            }
            const json = await apiCall('salvar_agendamento', {
                id: document.getElementById('agId').value,
                cliente_nome: document.getElementById('agCliente').value,
                cliente_telefone: document.getElementById('agTelefone').value,
                servico_id: document.getElementById('agServico').value,
                profissional_id: document.getElementById('agProfissional').value,
                data: document.getElementById('agData').value,
                hora: document.getElementById('agHora').value,
                status: document.getElementById('agStatus').value
            });
            if (json.status === 'success') {
                fecharModalAgendamento();
                carregarAgendamentos();
            } else {
                alert(json.message);
            }
        });
    }

    const formPromocao = document.getElementById('formPromocao');
    if (formPromocao) {
        formPromocao.addEventListener('submit', async (e) => {
            e.preventDefault();
            const json = await apiCall('adicionar_promocao', {
                titulo: document.getElementById('promoTitulo').value,
                desconto: document.getElementById('promoDesconto').value,
                validade: document.getElementById('promoValidade').value,
                descricao: document.getElementById('promoDescricao').value
            });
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

            const response = await fetch('api/Login.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, senha })
            });
            const result = await response.json();
            if (result.status === 'success') {
                window.location.href = 'Index.html';
            } else {
                alert(result.message);
            }
        });
    }
});

async function carregarServicos() {
    const grid = document.getElementById('gridServicos');
    if (!grid) return;
    const json = await apiCall('listar_servicos');
    grid.innerHTML = '';
    servicosCache = json.data || [];
    renderChecksServicos('profServicosChecks');
    atualizarOpcoesServicosAgendamento();

    (json.data || []).forEach(s => {
        const card = document.createElement('div');
        card.className = 'service-card';
        const precoNum = parseFloat(s.preço ?? s.preco ?? 0) || 0;
        const descTexto = s.descrição ?? s.descricao ?? '';
        card.innerHTML = `
            <div class="service-top">
                <div class="service-icon"><i class="fa-solid ${s.icone || 'fa-sparkles'}"></i></div>
                <div class="service-info">
                    <h3>${s.nome}</h3>
                    <p>${descTexto}</p>
                </div>
            </div>
            <div class="service-footer">
                <span class="price-tag">R$ ${precoNum.toFixed(2).replace('.', ',')}</span>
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
    document.getElementById('servicoPreco').value = servico ? (servico.preço ?? servico.preco ?? '') : '';
    document.getElementById('servicoIcone').value = servico ? (servico.icone || 'fa-scissors') : 'fa-scissors';
    document.getElementById('servicoDescricao').value = servico ? (servico.descrição ?? servico.descricao ?? '') : '';
    modal.classList.add('open');
}

function fecharModalServico() {
    document.getElementById('modalServico').classList.remove('open');
}

async function carregarProfissionais() {
    const grid = document.getElementById('gridProfissionais');
    if (!grid) return;
    const json = await apiCall('listar_profissionais');
    grid.innerHTML = '';
    profissionaisCache = json.data || [];
    atualizarProfissionaisDoAgendamento(document.getElementById('agProfissional')?.value || '');

    profissionaisCache.forEach(p => {
        const servicos = p.servicos || [];
        const chips = servicos.length
            ? servicos.map(s => `<span class="chip">${esc(s.nome)}</span>`).join('')
            : '<span class="chip chip-empty">Sem serviços associados</span>';
        const card = document.createElement('div');
        card.className = 'team-card';
        card.innerHTML = `
            <div class="team-card-header">
                <div>
                    <h4>${esc(p.nome)}</h4>
                    <div class="specialty">${esc(p.especialidade ?? p.specialidade ?? '')}</div>
                </div>
                <div class="team-card-actions">
                    <button class="btn-trash btn-edit" title="Alterar serviços" onclick="abrirModalProfServicos(${p.id})">
                        <i class="fa-solid fa-pen"></i>
                    </button>
                    <button class="btn-trash" title="Remover profissional" onclick="removerProfissional(${p.id})">
                        <i class="fa-regular fa-trash-can"></i>
                    </button>
                </div>
            </div>
            <div class="chip-list">${chips}</div>
            <div class="team-card-footer">
                <span>${esc(p.telefone || '')}</span>
                <div class="avatar-circle"><i class="fa-regular fa-user"></i></div>
            </div>
        `;
        grid.appendChild(card);
    });
}

function abrirModalProfServicos(id) {
    const prof = profissionaisCache.find(p => Number(p.id) === Number(id));
    if (!prof) return;
    document.getElementById('modalProfServicosTitulo').textContent = `Serviços de ${prof.nome}`;
    document.getElementById('profServicosId').value = prof.id;
    renderChecksServicos('profServicosEditChecks', (prof.servicos || []).map(s => Number(s.id)));
    document.getElementById('modalProfServicos').classList.add('open');
}

function fecharModalProfServicos() {
    document.getElementById('modalProfServicos').classList.remove('open');
}

async function removerProfissional(id) {
    if (!confirm('Deseja realmente remover este profissional? Os horários dele ficarão como "Não atribuído".')) return;
    await apiCall('remover_profissional', { id });
    await carregarProfissionais();
    carregarAgendamentos();
}

async function carregarPromocoes() {
    const grid = document.getElementById('gridPromocoes');
    if (!grid) return;
    const json = await apiCall('listar_promocoes');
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
    await apiCall('remover_promocao', { id });
    carregarPromocoes();
}

async function carregarAgendamentos() {
    const tbody = document.getElementById('tabelaAgendamentos');
    if (!tbody) return;
    const json = await apiCall('listar_agendamentos');
    tbody.innerHTML = '';

    const lista = json.data || [];
    agendamentosCache = lista;
    if (lista.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; color:var(--muted-text);">Nenhum agendamento encontrado.</td></tr>`;
        return;
    }

    lista.forEach(ag => {
        const tr = document.createElement('tr');
        const podeCancelar = ag.status !== 'Cancelado' && ag.status !== 'Concluido';
        tr.innerHTML = `
            <td>
                <strong>${esc(ag.cliente)}</strong>
                ${ag.cliente_telefone ? `<span class="cell-sub">${esc(ag.cliente_telefone)}</span>` : ''}
            </td>
            <td>${esc(ag.servico)}</td>
            <td>${esc(ag.profissional)}</td>
            <td>${esc(formatarData(ag.data_de_agendamento))}</td>
            <td>${esc(String(ag.tempo_de_agendamento || '').slice(0, 5))}</td>
            <td><span class="status-pill status-${esc(ag.status)}">${esc(ag.status)}</span></td>
            <td>
                <div class="row-actions">
                    <button class="btn-secondary" onclick="abrirModalAgendamento(${ag.id})">
                        <i class="fa-solid fa-pen"></i> Editar
                    </button>
                    ${podeCancelar
                        ? `<button class="btn-secondary" onclick="cancelarAgendamento(${ag.id})">Cancelar</button>`
                        : ''
                    }
                    <button class="btn-danger-sm" title="Remover agendamento" onclick="excluirAgendamento(${ag.id})">
                        <i class="fa-solid fa-trash"></i> Remover
                    </button>
                </div>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

async function cancelarAgendamento(id) {
    if (!confirm('Confirmar o cancelamento deste horário marcado?')) return;
    await apiCall('cancelar_agendamento', { id });
    carregarAgendamentos();
}

async function excluirAgendamento(id) {
    if (!confirm('Remover este agendamento definitivamente? Para manter o histórico, use "Cancelar".')) return;
    const json = await apiCall('excluir_agendamento', { id });
    if (json.status !== 'success') {
        alert(json.message);
        return;
    }
    carregarAgendamentos();
}

function atualizarOpcoesServicosAgendamento() {
    const select = document.getElementById('agServico');
    if (!select) return;
    const atual = select.value;
    select.innerHTML = '<option value="">Selecione o serviço</option>' +
        servicosCache.map(s => `<option value="${s.id}">${esc(s.nome)}</option>`).join('');
    select.value = servicosCache.some(s => String(s.id) === String(atual)) ? atual : '';
}

function atualizarProfissionaisDoAgendamento(profissionalSelecionado = '') {
    const selectServico = document.getElementById('agServico');
    const select = document.getElementById('agProfissional');
    const aviso = document.getElementById('agProfissionalAviso');
    if (!selectServico || !select || !aviso) return;

    const servicoId = Number(selectServico.value) || 0;
    aviso.textContent = '';

    if (!servicoId) {
        select.innerHTML = '<option value="">Escolha primeiro o serviço</option>';
        select.disabled = true;
        return;
    }

    const aptos = profissionaisCache.filter(p => (p.servicos || []).some(s => Number(s.id) === servicoId));
    if (aptos.length === 0) {
        select.innerHTML = '<option value="">Nenhum profissional realiza este serviço</option>';
        select.disabled = true;
        aviso.textContent = 'Associe um profissional a este serviço na aba Equipe & Profissionais.';
        return;
    }

    select.disabled = false;
    select.innerHTML = '<option value="">Selecione o profissional</option>' +
        aptos.map(p => `<option value="${p.id}">${esc(p.nome)}${p.especialidade ? ' — ' + esc(p.especialidade) : ''}</option>`).join('');
    select.value = aptos.some(p => String(p.id) === String(profissionalSelecionado)) ? String(profissionalSelecionado) : '';
}

function abrirModalAgendamento(id = null) {
    const ag = id ? agendamentosCache.find(a => Number(a.id) === Number(id)) : null;

    document.getElementById('modalAgendamentoTitulo').textContent = ag ? 'Alterar Agendamento' : 'Novo Agendamento';
    document.getElementById('agId').value = ag ? ag.id : '';
    document.getElementById('agCliente').value = ag ? (ag.cliente_nome || ag.cliente_email || '') : '';
    document.getElementById('agTelefone').value = ag ? (ag.cliente_telefone || '') : '';
    document.getElementById('agData').value = ag ? ag.data_de_agendamento : '';
    document.getElementById('agData').min = ag ? '' : dataDeHoje();
    document.getElementById('agHora').value = ag ? String(ag.tempo_de_agendamento || '').slice(0, 5) : '';
    document.getElementById('agStatus').value = ag ? ag.status : 'Pendente';

    atualizarOpcoesServicosAgendamento();
    document.getElementById('agServico').value = ag && ag.servico_id ? String(ag.servico_id) : '';
    atualizarProfissionaisDoAgendamento(ag && ag.profissional_id ? ag.profissional_id : '');

    document.getElementById('modalAgendamento').classList.add('open');
}

function fecharModalAgendamento() {
    document.getElementById('modalAgendamento').classList.remove('open');
}