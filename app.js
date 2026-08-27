const categories = ['酒店', '交通', '餐饮', '咖啡', '购物', '其他'];
const symbols = { CNY:'¥', USD:'$', EUR:'€', JPY:'¥', GBP:'£' };
const currencyNames = { CNY:'人民币', USD:'美元', EUR:'欧元', JPY:'日元', GBP:'英镑' };
const storageKey = 'travel-expenses-v1';
const budgetKey = 'travel-budget-v1';
const form = document.querySelector('#expenseForm');
const dateInput = document.querySelector('#date');
const list = document.querySelector('#expenseList');
const recordsCard = document.querySelector('.records-card');
let expenses = JSON.parse(localStorage.getItem(storageKey) || '[]');
let budgetSettings = JSON.parse(localStorage.getItem(budgetKey) || '{"amount":"","days":7,"currency":"CNY"}');
let editingId = null;
dateInput.value = new Date().toISOString().slice(0,10);
document.querySelector('#budget').value = budgetSettings.amount || '';
document.querySelector('#tripDays').value = budgetSettings.days || 7;
document.querySelector('#reportCurrency').value = budgetSettings.currency || 'CNY';

function money(value, currency) { return `${symbols[currency] || currency} ${Number(value).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`; }
function save() { localStorage.setItem(storageKey, JSON.stringify(expenses)); }
function render() {
  const baseCurrency = document.querySelector('#reportCurrency').value;
  const total = expenses.filter(x => x.currency === baseCurrency).reduce((sum,x) => sum + Number(x.amount), 0);
  document.querySelector('#totalAmount').textContent = money(total, baseCurrency);
  document.querySelector('#totalHint').textContent = expenses.length ? `共 ${expenses.length} 笔记录 · 仅统计${currencyNames[baseCurrency]}` : '还没有消费记录';
  document.querySelector('#summaryCurrency').textContent = currencyNames[baseCurrency];
  renderBudget(total, baseCurrency);
  const max = Math.max(...categories.map(c => expenses.filter(x=>x.category===c && x.currency===baseCurrency).reduce((s,x)=>s+Number(x.amount),0)), 1);
  const summary = document.querySelector('#categorySummary'); summary.innerHTML = '';
  categories.forEach(category => { const value = expenses.filter(x => x.category === category && x.currency === baseCurrency).reduce((sum,x) => sum + Number(x.amount),0); const node = document.querySelector('#categoryTemplate').content.cloneNode(true); node.querySelector('.category-name').textContent = category; node.querySelector('.category-value').textContent = money(value,baseCurrency); node.querySelector('.bar-fill').style.width = `${value / max * 100}%`; summary.append(node); });
  list.innerHTML = expenses.slice().reverse().map(x => `<tr><td>${x.date}</td><td>${x.category}</td><td>${escapeHtml(x.item)}</td><td class="amount">${money(x.amount,x.currency)}</td><td class="row-actions"><button class="edit" data-id="${x.id}" type="button">修改</button><button class="delete" data-id="${x.id}" aria-label="删除此记录" type="button">×</button></td></tr>`).join('');
  recordsCard.classList.toggle('has-records', expenses.length > 0);
}
function renderBudget(total, currency) {
  const budget = Number(budgetSettings.amount);
  const stats = document.querySelector('#budgetStats');
  const empty = document.querySelector('#budgetEmpty');
  const bar = document.querySelector('#budgetBar');
  if (!budget || budget <= 0) { stats.hidden = true; bar.hidden = true; empty.hidden = false; return; }
  empty.hidden = true; stats.hidden = false; bar.hidden = false;
  const percentage = total / budget * 100;
  const matching = expenses.filter(x => x.currency === currency);
  let forecast = total;
  if (matching.length) {
    const firstDate = new Date(`${matching.map(x => x.date).sort()[0]}T00:00:00`);
    const today = new Date(); today.setHours(0,0,0,0);
    const elapsedDays = Math.max(1, Math.floor((today - firstDate) / 86400000) + 1);
    forecast = total / elapsedDays * Number(budgetSettings.days || 7);
  }
  document.querySelector('#spentAmount').textContent = money(total,currency);
  document.querySelector('#remainingAmount').textContent = money(budget - total,currency);
  document.querySelector('#budgetPercent').textContent = `${percentage.toFixed(1)}%`;
  document.querySelector('#forecastAmount').textContent = money(forecast,currency);
  const fill = document.querySelector('#budgetBarFill'); fill.style.width = `${Math.min(percentage,100)}%`;
  bar.classList.toggle('over-budget', percentage > 100);
}
function escapeHtml(text) { const el=document.createElement('div'); el.textContent=text; return el.innerHTML; }
function resetForm() { form.reset(); dateInput.value = new Date().toISOString().slice(0,10); editingId = null; document.querySelector('#submitExpense').textContent = '添加消费'; document.querySelector('#cancelEdit').hidden = true; }
form.addEventListener('submit', event => { event.preventDefault(); const data = Object.fromEntries(new FormData(form)); const record = { ...data, amount:Number(data.amount) }; if (editingId) expenses = expenses.map(x => x.id === editingId ? { ...record, id:x.id } : x); else expenses.push({ ...record, id:crypto.randomUUID() }); save(); resetForm(); render(); });
document.querySelector('#reportCurrency').addEventListener('change', event => { budgetSettings.currency = event.target.value; localStorage.setItem(budgetKey, JSON.stringify(budgetSettings)); render(); });
document.querySelector('#budget').addEventListener('input', event => { budgetSettings.amount = event.target.value; localStorage.setItem(budgetKey, JSON.stringify(budgetSettings)); render(); });
document.querySelector('#tripDays').addEventListener('input', event => { budgetSettings.days = Math.max(1, Number(event.target.value) || 1); localStorage.setItem(budgetKey, JSON.stringify(budgetSettings)); render(); });
document.querySelector('#cancelEdit').addEventListener('click', resetForm);
list.addEventListener('click', event => { const id = event.target.dataset.id; if (!id) return; if (event.target.classList.contains('edit')) { const expense = expenses.find(x => x.id === id); if (!expense) return; editingId = id; dateInput.value = expense.date; document.querySelector('#category').value = expense.category; document.querySelector('#item').value = expense.item; document.querySelector('#amount').value = expense.amount; document.querySelector('#currency').value = expense.currency; document.querySelector('#submitExpense').textContent = '保存修改'; document.querySelector('#cancelEdit').hidden = false; document.querySelector('#item').focus(); return; } expenses = expenses.filter(x => x.id !== id); save(); render(); });
document.querySelector('#clearAll').addEventListener('click', () => { if (expenses.length && confirm('确定要清空全部消费记录吗？此操作无法撤销。')) { expenses=[]; save(); render(); } });
render();
