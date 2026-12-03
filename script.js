// Хеш-таблиця: код категорії -> назва категорії.
const categories = { programming: 'Програмування', linux: 'Linux', devops: 'DevOps' };
const byId = id => document.getElementById(id);
const pageSize = 3;
let resources = [];
let filtered = [];
let currentPage = 1;
let requestNumber = 0;

function groupByCategory(items) {
    const groups = {};
    for (const item of items) {
        if (!groups[item.category]) groups[item.category] = [];
        groups[item.category].push(item);
    }
    return groups;
}

function filterResources(items, query, category) {
    return items.filter(item =>
        (category === 'all' || item.category === category) &&
        item.name.toLowerCase().includes(query.toLowerCase()));
}

function message(text, error = false) {
    byId('message').textContent = text;
    byId('message').classList.toggle('error', error);
}

function renderStats() {
    const groups = groupByCategory(resources);
    byId('stats').replaceChildren();
    for (const [key, name] of Object.entries(categories)) {
        const div = document.createElement('div');
        div.className = 'stat';
        div.textContent = `${name}: `;
        const count = document.createElement('strong');
        count.textContent = (groups[key] || []).length;
        div.append(count);
        byId('stats').append(div);
    }
}

function renderTable() {
    const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
    currentPage = Math.min(currentPage, pages);
    const start = (currentPage - 1) * pageSize;
    const rows = filtered.slice(start, start + pageSize);
    const tbody = byId('resources');
    tbody.replaceChildren();
    for (const item of rows) {
        const tr = document.createElement('tr');
        for (const value of [item.name, categories[item.category], item.description]) {
            const td = document.createElement('td');
            td.textContent = value;
            tr.append(td);
        }
        const td = document.createElement('td');
        const button = document.createElement('button');
        button.textContent = 'Деталі';
        button.addEventListener('click', () => showDetails(item));
        td.append(button);
        tr.append(td);
        tbody.append(tr);
    }
    if (!rows.length) {
        const tr = tbody.insertRow();
        const td = tr.insertCell();
        td.colSpan = 4;
        td.textContent = 'За цими умовами ресурсів не знайдено.';
    }
    message(`Знайдено ресурсів: ${filtered.length} із ${resources.length}`);
    byId('page').textContent = `Сторінка ${currentPage} з ${pages}`;
    byId('prev').disabled = currentPage <= 1;
    byId('next').disabled = currentPage >= pages;
}

function applyFilters(event) {
    event.preventDefault();
    const query = byId('search').value.trim();
    const category = byId('category').value;
    // Порожній пошук дозволений лише при виборі категорії.
    if ((!query && category === 'all') || (query && !/[\p{L}]/u.test(query))) {
        message('Введіть назву з літерами або виберіть категорію.', true);
        return;
    }
    filtered = filterResources(resources, query, category);
    currentPage = 1;
    renderTable();
    byId('search').value = '';
}

async function showDetails(item) {
    // Номер запиту не дозволяє старій відповіді замінити новішу.
    const id = ++requestNumber;
    const details = byId('details');
    details.classList.remove('error');
    details.textContent = `Завантаження: ${item.name}…`;
    try {
        const response = await fetch(`https://api.github.com/repos/${item.repo}`);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = await response.json();
        if (id !== requestNumber) return;
        details.replaceChildren();
        for (const text of [
            `Репозиторій: ${data.full_name}`,
            `Зірки: ${data.stargazers_count}`,
            `Форки: ${data.forks_count}`,
            `Основна мова: ${data.language || 'Не вказано'}`
        ]) {
            const p = document.createElement('p');
            p.textContent = text;
            details.append(p);
        }
        const link = document.createElement('a');
        link.href = `https://github.com/${item.repo}`;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.textContent = 'Відкрити репозиторій на GitHub';
        details.append(link);
    } catch (error) {
        if (id !== requestNumber) return;
        details.classList.add('error');
        details.textContent = `Не вдалося отримати дані GitHub (${error.message}). Перевірте інтернет або повторіть пізніше.`;
    }
}

async function loadResources() {
    try {
        const response = await fetch('./resources.json');
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        resources = await response.json();
        filtered = [...resources];
        for (const [key, name] of Object.entries(categories)) {
            const option = document.createElement('option');
            option.value = key;
            option.textContent = name;
            byId('category').append(option);
        }
        renderStats();
        renderTable();
        byId('search-button').disabled = false;
        byId('reset').disabled = false;
        console.log('Групування ресурсів:', groupByCategory(resources));
    } catch (error) {
        message('Не вдалося завантажити каталог. Запустіть сайт через локальний HTTP-сервер.', true);
        console.error(error);
    }
}

byId('search-form').addEventListener('submit', applyFilters);
byId('reset').addEventListener('click', () => {
    byId('search').value = '';
    byId('category').value = 'all';
    filtered = [...resources];
    currentPage = 1;
    renderTable();
});
byId('prev').addEventListener('click', () => { currentPage--; renderTable(); });
byId('next').addEventListener('click', () => { currentPage++; renderTable(); });
loadResources();
