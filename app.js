'use strict';
/* =========================================
   CAUCE 3.0
   MOTOR DE FUNCIONAMIENTO
   ========================================= */
const STORAGE_KEY = 'cauce_v3_data';
const THEME_KEY = 'cauce_v3_theme';
const COLORS = ['purple','peach','mint','yellow'];
let demoMode = false;
let selectedColor = 'purple';
let insightIndex = 0;
let notificationTimer = null;
let storageFailed = false;
let data = loadData();
let demoData = null;
/* =========================================
   ESTRUCTURA DE DATOS
   ========================================= */
function emptyData(){
return {
version:3,
goals:[],
events:[],
reviews:[]
};
}
function normalizeData(raw){
return validateImportedData(raw);
}
function loadData(){
try{
const stored = localStorage.getItem(STORAGE_KEY);
if(!stored){
return emptyData();
}
return normalizeData(JSON.parse(stored));
}catch(error){
console.warn('No se pudieron cargar los datos',error);
return emptyData();
}
}
function saveData(){
storageFailed = false;
if(demoMode){
return;
}
try{
localStorage.setItem(
STORAGE_KEY,
JSON.stringify(data)
);
}catch(error){
storageFailed = true;
notify(
'No se pudo guardar',
'Descarga un respaldo y revisa el espacio disponible.'
);
}
}
function activeData(){
return demoMode ? demoData : data;
}
function createId(){
if(window.crypto && crypto.randomUUID){
return crypto.randomUUID();
}
return Date.now().toString(36) +
Math.random().toString(36).slice(2);
}
/* =========================================
   UTILIDADES
   ========================================= */
function $(id){
return document.getElementById(id);
}
function escapeHTML(value){
return String(value ?? '')
.replace(/&/g,'&amp;')
.replace(/</g,'&lt;')
.replace(/>/g,'&gt;')
.replace(/"/g,'&quot;')
.replace(/'/g,'&#39;');
}
function safeColor(color){
return COLORS.includes(color)
? color
: 'purple';
}
function numeric(value){
return Number.isFinite(Number(value))
? Number(value)
: 0;
}
function formatNumber(value){
return new Intl.NumberFormat('es-CL',{
maximumFractionDigits:2
}).format(numeric(value));
}
function formatDate(value){
const date = new Date(value);
if(Number.isNaN(date.getTime())){
return 'Fecha desconocida';
}
return new Intl.DateTimeFormat('es-CL',{
day:'2-digit',
month:'short',
year:'numeric',
hour:'2-digit',
minute:'2-digit'
}).format(date);
}
function calculateProgress(goal){
const target = numeric(goal.target);
if(target <= 0){
return 0;
}
return Math.min(
100,
Math.max(
0,
numeric(goal.current) / target * 100
)
);
}
function notify(title,message){
if (storageFailed && title !== 'No se pudo guardar') { title = 'No se pudo guardar'; message = 'Descarga un respaldo desde Ajustes antes de cerrar esta página.'; }
const dialog = document.querySelector('dialog[open]');
if (dialog) {
  let alert = dialog.querySelector('.dialog-alert');
  if (!alert) {
    alert = document.createElement('p');
    alert.className = 'dialog-alert';
    alert.setAttribute('role','alert');
    dialog.querySelector('.modal-header').after(alert);
  }
  alert.textContent = title + '. ' + message;
  return;
}
$('notification-title').textContent = title;
$('notification-text').textContent = message;
$('notification').classList.remove('hidden');
clearTimeout(notificationTimer);
notificationTimer = setTimeout(()=>{
$('notification').classList.add('hidden');
},3500);
}
function closeDialog(id){
const dialog = $(id);
if(dialog && dialog.open){
dialog.close();
}
}
/* =========================================
   NAVEGACIÓN
   ========================================= */
function navigate(view){
const target = $('view-' + view);
if(!target){
return;
}
document.querySelectorAll('.view')
.forEach(section=>{
section.classList.add('hidden');
});
target.classList.remove('hidden');
if (location.hash !== '#' + view) history.pushState(null, '', '#' + view);
document.querySelectorAll(
'.navigation button'
).forEach(button=>{
const active =
button.dataset.view === view;
button.classList.toggle('active',active);
if(active){
button.setAttribute(
'aria-current',
'page'
);
}else{
button.removeAttribute('aria-current');
}
});
render();
window.scrollTo({
top:0,
behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
});
}
/* =========================================
   REGISTRO DE EVENTOS
   ========================================= */
function addEvent(type,goal,detail){
activeData().events.push({
id:createId(),
type:type,
goalId:goal ? goal.id : null,
goalName:goal ? goal.name : '',
detail:detail,
date:new Date().toISOString()
});
}
function commit(){
if(!demoMode){
saveData();
}
render();
}
/* =========================================
   CREACIÓN Y EDICIÓN DE METAS
   ========================================= */
function openGoalModal(id = null){
const goal = activeData().goals
.find(item=>item.id === id);
$('goal-id').value = goal ? goal.id : '';
$('goal-name').value = goal ? goal.name : '';
$('goal-reason').value = goal ? goal.reason : '';
$('goal-target').value = goal ? goal.target : 100;
$('goal-current').value = goal ? goal.current : 0;
$('goal-unit').value = goal ? goal.unit : '%';
$('goal-next').value = goal ? goal.next : '';
$('modal-title').textContent =
goal ? 'Editar meta' : 'Crear una meta';
selectColor(goal ? goal.color : 'purple');
clearDialogAlert('goal-modal');
$('goal-modal').showModal();
}
function closeGoalModal(){
closeDialog('goal-modal');
}
function selectColor(color){
selectedColor = safeColor(color);
document.querySelectorAll('.color-choice')
.forEach(button=>{
const selected =
button.dataset.color === selectedColor;
button.classList.toggle('selected',selected);
button.setAttribute(
'aria-pressed',
String(selected)
);
});
}
function saveGoal(){
const name = $('goal-name').value.trim();
const reason = $('goal-reason').value.trim();
const target = Number($('goal-target').value);
const current = Number($('goal-current').value);
const unit = $('goal-unit').value.trim() || '%';
const next = $('goal-next').value.trim();
const id = $('goal-id').value;
if(!name){
notify(
'Falta un nombre',
'Escribe qué quieres mover.'
);
$('goal-name').focus();
return;
}
if(!Number.isFinite(target) || target <= 0){
notify(
'Revisa el objetivo',
'Debe ser un número mayor que cero.'
);
return;
}
if(!Number.isFinite(current) || current < 0){
notify(
'Revisa el avance',
'No puede ser negativo.'
);
return;
}
if(current > target){
notify('Revisa el avance', 'El avance actual no puede superar el objetivo.');
return;
}
const existing = activeData().goals
.find(goal=>goal.id === id);
if(existing){
existing.name = name;
existing.reason = reason;
existing.target = target;
existing.current = current;
existing.unit = unit;
existing.next = next;
existing.color = selectedColor;
existing.updatedAt = new Date().toISOString();
addEvent(
'edit',
existing,
'La meta fue actualizada.'
);
}else{
const goal = {
id:createId(),
name:name,
reason:reason,
target:target,
current:current,
unit:unit,
next:next,
color:selectedColor,
createdAt:new Date().toISOString(),
updatedAt:new Date().toISOString()
};
activeData().goals.push(goal);
addEvent(
'create',
goal,
'Comenzó una nueva meta.'
);
}
closeGoalModal();
commit();
notify(
existing ? 'Meta actualizada' : 'Nuevo camino creado',
'Tu siguiente movimiento ya está registrado.'
);
}
/* =========================================
   REGISTRAR AVANCES
   ========================================= */
function openProgressModal(id){
const goal = activeData().goals
.find(item=>item.id === id);
if(!goal){
return;
}
$('progress-goal-id').value = goal.id;
$('progress-value').value = 1;
$('progress-note').value = '';
clearDialogAlert('progress-modal');
$('progress-modal').showModal();
}
function closeProgressModal(){
closeDialog('progress-modal');
}
function saveProgress(){
const id = $('progress-goal-id').value;
const goal = activeData().goals
.find(item=>item.id === id);
if(!goal){
return;
}
const amount = Number(
$('progress-value').value
);
const note = $('progress-note').value.trim();
if(!Number.isFinite(amount) || amount <= 0){
notify(
'Avance inválido',
'Ingresa una cantidad mayor que cero.'
);
return;
}
const previous = numeric(goal.current);
if (previous >= numeric(goal.target)) {
  notify('Meta completada', 'Esta meta ya alcanzó su objetivo.');
  return;
}
goal.current = Math.min(
numeric(goal.target),
previous + amount
);
goal.updatedAt = new Date().toISOString();
const actualAdvance = goal.current - previous;
addEvent(
'progress',
goal,
'+' + formatNumber(actualAdvance) +
' ' + goal.unit +
(note ? ' — ' + note : '')
);
closeProgressModal();
commit();
notify(
'Movimiento registrado',
'Avanzaste ' +
formatNumber(actualAdvance) +
' ' + goal.unit + '.'
);
}
/* =========================================
   RECUPERAR EL RUMBO
   ========================================= */
function openRecoveryModal(id){
const goal = activeData().goals
.find(item=>item.id === id);
if(!goal){
return;
}
$('recovery-goal-id').value = goal.id;
$('recovery-reason').value = '';
$('recovery-action').value = '';
$('recovery-next').value = goal.next || '';
clearDialogAlert('recovery-modal');
$('recovery-modal').showModal();
}
function closeRecoveryModal(){
closeDialog('recovery-modal');
}
function saveRecovery(){
const id = $('recovery-goal-id').value;
const goal = activeData().goals
.find(item=>item.id === id);
if(!goal){
return;
}
const reason = $('recovery-reason').value.trim();
const action = $('recovery-action').value.trim();
const next = $('recovery-next').value.trim();
if(!action && !next){
notify(
'Define una alternativa',
'Escribe una estrategia o un pequeño paso.'
);
return;
}
if(next){
goal.next = next;
}
goal.updatedAt = new Date().toISOString();
const details = [
reason ? 'Cambio: ' + reason : '',
action ? 'Alternativa: ' + action : '',
next ? 'Siguiente paso: ' + next : ''
].filter(Boolean).join('\n');
addEvent(
'recovery',
goal,
details
);
closeRecoveryModal();
commit();
notify(
'Rumbo recuperado',
'Cambiaste la estrategia, no necesariamente el destino.'
);
}
/* =========================================
   TARJETAS DE METAS
   ========================================= */
function goalCard(goal){
const progress = calculateProgress(goal);
const color = safeColor(goal.color);
const complete = progress >= 100;
return `
<article class="goal-card ${color}">
<div class="goal-top">
<div>
<div class="goal-icon">
${complete ? '✓' : '◎'}
</div>
<h3>${escapeHTML(goal.name)}</h3>
<div class="goal-reason">
${escapeHTML(
goal.reason || 'Una posibilidad en construcción.'
)}
</div>
</div>
</div>
<div class="goal-percentage">
${Math.round(progress)}%
</div>
<div class="goal-progress"
role="progressbar"
aria-valuemin="0"
aria-valuemax="100"
aria-valuenow="${Math.round(progress)}">
<div class="goal-progress-fill"
style="width:${progress}%">
</div>
</div>
<div class="goal-values">
<span>
${formatNumber(goal.current)}
${escapeHTML(goal.unit)}
</span>
<span>
Meta:
${formatNumber(goal.target)}
${escapeHTML(goal.unit)}
</span>
</div>
<div class="goal-next">
<strong>Siguiente movimiento</strong>
${escapeHTML(
goal.next || 'Definir un pequeño paso.'
)}
</div>
<div class="goal-actions">
<button
data-action="progress"
data-id="${escapeHTML(goal.id)}"
${complete ? 'disabled' : ''}>
${complete ? 'Completada ✓' : '+ Avanzar'}
</button>
<button
data-action="recovery"
data-id="${escapeHTML(goal.id)}">
Recuperar
</button>
<button
data-action="edit"
data-id="${escapeHTML(goal.id)}">
Editar
</button>
<button
data-action="delete"
data-id="${escapeHTML(goal.id)}">
Eliminar
</button>
</div>
</article>
`;
}
function emptyState(title,text,button){
return `
<div class="empty-state">
<div class="empty-state-icon">✦</div>
<h3>${escapeHTML(title)}</h3>
<p>${escapeHTML(text)}</p>
${button ? `
<button
class="button primary"
data-action="create">
Crear una meta →
</button>
` : ''}
</div>
`;
}
function renderGoals(){
const goals = activeData().goals;
const cards = goals.map(goalCard).join('');
$('dashboard-goals').innerHTML =
goals.length
? goals.slice(0,4).map(goalCard).join('')
: emptyState(
'Tu camino todavía está abierto.',
'Comienza con una meta que tenga sentido para ti.',
true
);
$('all-goals').innerHTML =
goals.length
? cards
: emptyState(
'¿Qué quieres mover?',
'No necesitas un plan perfecto para comenzar.',
true
);
const pending = goals.filter(
goal=>calculateProgress(goal) < 100
);
$('recovery-goals').innerHTML =
pending.length
? pending.map(goalCard).join('')
: emptyState(
'No hay metas pendientes.',
'Puedes volver aquí cuando necesites ajustar una estrategia.',
false
);
}
/* =========================================
   ACCIONES DE LAS TARJETAS
   ========================================= */
document.addEventListener('click',event=>{
const button = event.target.closest('[data-action]');
if(!button){
return;
}
const action = button.dataset.action;
const id = button.dataset.id;
if(action === 'create'){
openGoalModal();
}
if(action === 'progress'){
openProgressModal(id);
}
if(action === 'recovery'){
openRecoveryModal(id);
}
if(action === 'edit'){
openGoalModal(id);
}
if(action === 'delete'){
deleteGoal(id);
}
});
function deleteGoal(id){
const goal = activeData().goals
.find(item=>item.id === id);
if(!goal){
return;
}
const accepted = window.confirm(
'¿Eliminar la meta "' +
goal.name +
'"? Su historial de movimientos se conservará.'
);
if(!accepted){
return;
}
activeData().goals =
activeData().goals.filter(
item=>item.id !== id
);
addEvent(
'delete',
goal,
'La meta fue eliminada. Su historial se conserva.'
);
commit();
notify(
'Meta eliminada',
'Los movimientos anteriores siguen en tu historia.'
);
}
/* =========================================
   TABLERO PRINCIPAL
   ========================================= */
function renderDashboard(){
const current = activeData();
const goals = current.goals;
const events = current.events;
const activeGoals = goals.filter(
goal=>calculateProgress(goal) < 100
);
const average = goals.length
? goals.reduce(
(sum,goal)=>sum + calculateProgress(goal),
0
) / goals.length
: 0;
$('stat-goals').textContent =
activeGoals.length;
$('stat-progress').textContent =
Math.round(average) + '%';
$('stat-events').textContent =
events.length;
$('stat-recoveries').textContent =
events.filter(
event=>event.type === 'recovery'
).length;
const nextGoal = activeGoals.find(
goal=>String(goal.next || '').trim()
) || activeGoals[0];
if(nextGoal){
$('next-title').textContent =
nextGoal.name;
$('next-description').textContent =
nextGoal.next ||
'Define el movimiento más pequeño que puedes realizar.';
$('next-button').textContent =
nextGoal.next ? 'Avanzar' : 'Definir paso';
$('next-button').onclick = ()=>{
if(nextGoal.next){
openProgressModal(nextGoal.id);
}else{
openGoalModal(nextGoal.id);
}
};
}else if(goals.length){
$('next-title').textContent =
'Has completado tus metas actuales.';
$('next-description').textContent =
'Puedes iniciar un nuevo camino cuando lo decidas.';
$('next-button').textContent =
'Crear nueva meta';
$('next-button').onclick = ()=>openGoalModal();
}else{
$('next-title').textContent =
'Todo empieza con algo pequeño.';
$('next-description').textContent =
'Crea una meta y descubre qué puedes hacer hoy.';
$('next-button').textContent =
'Comenzar';
$('next-button').onclick = ()=>openGoalModal();
}
}
/* =========================================
   SIMULADOR DE ESCENARIOS
   ========================================= */
function renderSimulationOptions(){
const select = $('simulation-goal');
const previous = select.value;
const goals = activeData().goals.filter(
goal=>calculateProgress(goal) < 100
);
select.innerHTML = '';
if(!goals.length){
const option = document.createElement('option');
option.value = '';
option.textContent =
'No hay metas pendientes';
select.appendChild(option);
return;
}
goals.forEach(goal=>{
const option = document.createElement('option');
option.value = goal.id;
option.textContent =
goal.name + ' (' + goal.unit + ')';
select.appendChild(option);
});
if(goals.some(goal=>goal.id === previous)){
select.value = previous;
}
}
function updateSimulationLabel(){
$('weeks-label').textContent =
$('simulation-weeks').value + ' semanas';
}
function prepareSimulation(){
resetSimulation();
}
function resetSimulation(){
$('simulation-percent').textContent = '0%';
$('simulation-additional').textContent = '0';
$('simulation-total').textContent = '0';
$('simulation-time').textContent = '—';
$('simulation-ring').style.strokeDashoffset =
'515.22';
}
function runSimulation(){
const goal = activeData().goals.find(
item=>item.id === $('simulation-goal').value
);
if(!goal){
notify(
'No hay una meta seleccionada',
'Crea una meta pendiente para simular.'
);
return;
}
const rate = Number($('simulation-rate').value);
if (!Number.isFinite(rate) || rate <= 0) {
  notify('Revisa el ritmo', 'Ingresa un avance semanal mayor que cero.');
  return;
}
const weeks = Number($('simulation-weeks').value);
const remaining = Math.max(
0,
numeric(goal.target) - numeric(goal.current)
);
const additional = Math.min(
remaining,
rate * weeks
);
const total = numeric(goal.current) + additional;
const percentage = Math.min(
100,
total / numeric(goal.target) * 100
);
const estimatedWeeks = Math.ceil(
remaining / rate
);
$('simulation-percent').textContent =
Math.round(percentage) + '%';
$('simulation-additional').textContent =
'+' + formatNumber(additional) + ' ' + goal.unit;
$('simulation-total').textContent =
formatNumber(total) + ' ' + goal.unit;
$('simulation-time').textContent =
estimatedWeeks + ' semanas';
$('simulation-ring').style.strokeDashoffset =
String(515.22 * (1 - percentage / 100));
}
$('simulation-rate').addEventListener(
'input',
resetSimulation
);
$('simulation-weeks').addEventListener(
'input',
resetSimulation
);
/* =========================================
   HISTORIA Y GRÁFICO DE ACTIVIDAD
   ========================================= */
function localDayKey(value){
const date = new Date(value);
if(Number.isNaN(date.getTime())){
return '';
}
return [
date.getFullYear(),
String(date.getMonth()+1).padStart(2,'0'),
String(date.getDate()).padStart(2,'0')
].join('-');
}
function lastSevenDays(){
const days = [];
for(let i=6;i>=0;i--){
const date = new Date();
date.setHours(12,0,0,0);
date.setDate(date.getDate()-i);
days.push(date);
}
return days;
}
function renderActivityChart(){
const events = activeData().events;
const days = lastSevenDays();
const counts = days.map(date=>
events.filter(
event=>
localDayKey(event.date) === localDayKey(date)
).length
);
const max = Math.max(1,...counts);
$('activity-chart').innerHTML =
days.map((date,index)=>{
const height = Math.max(
5,
counts[index] / max * 130
);
const label = new Intl.DateTimeFormat(
'es-CL',
{weekday:'short'}
).format(date);
return `
<div class="activity-bar-container">
<strong>${counts[index]}</strong>
<div class="activity-bar"
style="height:${height}px"
title="${counts[index]} movimientos">
</div>
<span>${escapeHTML(label)}</span>
</div>
`;
}).join('');
}
function eventTitle(event){
const titles = {
create:'Nueva meta',
edit:'Meta actualizada',
progress:'Un paso adelante',
recovery:'Cambio de rumbo',
review:'Revisión semanal',
delete:'Meta eliminada'
};
return titles[event.type] || 'Movimiento';
}
function renderHistory(){
const events = [...activeData().events]
.sort((a,b)=>
new Date(b.date) - new Date(a.date)
);
if(!events.length){
$('history-list').innerHTML =
emptyState(
'Tu historia comienza hoy.',
'Cada movimiento que registres aparecerá aquí.',
false
);
return;
}
$('history-list').innerHTML =
events.map(event=>{
const cssClass =
event.type === 'progress'
? 'progress'
: event.type === 'recovery'
? 'recovery'
: event.type === 'review'
? 'review'
: '';
return `
<article class="timeline-item ${cssClass}">
<small>${escapeHTML(formatDate(event.date))}</small>
<h3>${escapeHTML(eventTitle(event))}</h3>
${event.goalName ? `
<strong>${escapeHTML(event.goalName)}</strong>
` : ''}
<p>${escapeHTML(event.detail || '')}</p>
</article>
`;
}).join('');
}
/* =========================================
   REVISIÓN SEMANAL
   ========================================= */
function startOfWeek(){
const date = new Date();
date.setHours(0,0,0,0);
const day = date.getDay();
const difference = day === 0 ? 6 : day - 1;
date.setDate(date.getDate() - difference);
return date;
}
function currentWeekEvents(){
const start = startOfWeek();
return activeData().events.filter(event=>{
const date = new Date(event.date);
return !Number.isNaN(date.getTime()) &&
date >= start && date <= new Date();
});
}
function renderWeeklyReview(){
const events = currentWeekEvents();
$('weekly-events').textContent =
events.length;
$('weekly-progress').textContent =
events.filter(
event=>event.type === 'progress'
).length;
$('weekly-recoveries').textContent =
events.filter(
event=>event.type === 'recovery'
).length;
}
function saveWeeklyReview(){
const achievement =
$('weekly-achievement').value.trim();
const learning =
$('weekly-learning').value.trim();
const next =
$('weekly-next').value.trim();
if(!achievement && !learning && !next){
notify(
'Reflexión vacía',
'Escribe al menos una observación.'
);
return;
}
const review = {
id:createId(),
date:new Date().toISOString(),
achievement:achievement,
learning:learning,
next:next
};
activeData().reviews.push(review);
addEvent(
'review',
null,
[
achievement ? 'Avances: ' + achievement : '',
learning ? 'Aprendizaje: ' + learning : '',
next ? 'Prioridad: ' + next : ''
].filter(Boolean).join('\n')
);
$('weekly-achievement').value = '';
$('weekly-learning').value = '';
$('weekly-next').value = '';
commit();
notify(
'Reflexión guardada',
'Tu experiencia también forma parte del progreso.'
);
}
/* =========================================
   IDEAS PARA EXPLORAR
   ========================================= */
const insights = [
{
title:'El progreso no siempre es lineal.',
text:'Cambiar la estrategia puede ser una forma de seguir avanzando.'
},
{
title:'Una meta puede dividirse.',
text:'Si algo parece demasiado grande, busca una acción de diez minutos.'
},
{
title:'La velocidad no es el único indicador.',
text:'La continuidad también merece ser observada.'
},
{
title:'Los recursos cambian.',
text:'Un plan puede ajustarse cuando cambia el tiempo, el dinero o la energía disponible.'
},
{
title:'No todo necesita comenzar hoy.',
text:'Elegir una prioridad puede evitar que varias posibilidades compitan entre sí.'
},
{
title:'Recuperar también es construir.',
text:'Revisar lo que dejó de funcionar puede abrir una alternativa mejor.'
}
];
function refreshInsight(){
insightIndex =
(insightIndex + 1) % insights.length;
$('insight-title').textContent =
insights[insightIndex].title;
$('insight-text').textContent =
insights[insightIndex].text;
}
/* =========================================
   MODO DEMOSTRACIÓN AISLADO
   ========================================= */
function buildDemoData(){
const now = new Date().toISOString();
return {
version:3,
goals:[
{
id:'demo-python',
name:'Aprender Python',
reason:'Desarrollar nuevas capacidades profesionales.',
target:100,
current:65,
unit:'%',
next:'Practicar durante 20 minutos.',
color:'purple',
createdAt:now,
updatedAt:now
},
{
id:'demo-income',
name:'Generar ingresos adicionales',
reason:'Construir una fuente de ingresos complementaria.',
target:300000,
current:120000,
unit:'CLP',
next:'Preparar una propuesta de servicio.',
color:'peach',
createdAt:now,
updatedAt:now
},
{
id:'demo-reading',
name:'Recuperar el hábito de lectura',
reason:'Reservar tiempo para aprender.',
target:12,
current:4,
unit:'libros',
next:'Leer cinco páginas.',
color:'mint',
createdAt:now,
updatedAt:now
}
],
events:[
{
id:'demo-event-1',
type:'create',
goalId:'demo-python',
goalName:'Aprender Python',
detail:'Comenzó una nueva meta.',
date:now
},
{
id:'demo-event-2',
type:'progress',
goalId:'demo-python',
goalName:'Aprender Python',
detail:'+5 % — Práctica de funciones.',
date:now
},
{
id:'demo-event-3',
type:'recovery',
goalId:'demo-income',
goalName:'Generar ingresos adicionales',
detail:'Alternativa: simplificar la oferta inicial.',
date:now
}
],
reviews:[]
};
}
function startDemo(){
if(demoMode){
navigate('inicio');
return;
}
demoData = buildDemoData();
demoMode = true;
$('demo-banner').classList.remove('hidden');
clearWeeklyInputs();
navigate('inicio');
notify(
'Modo exploración',
'Puedes experimentar sin modificar tus datos reales.'
);
}
function exitDemo(){
demoMode = false;
demoData = null;
$('demo-banner').classList.add('hidden');
clearWeeklyInputs();
navigate('inicio');
notify(
'Volviste a tu espacio',
'Tus datos personales permanecen independientes.'
);
}
function clearWeeklyInputs(){
$('weekly-achievement').value = '';
$('weekly-learning').value = '';
$('weekly-next').value = '';
}
/* =========================================
   MODO OSCURO
   ========================================= */
function applyTheme(theme){
document.body.classList.toggle(
'dark',
theme === 'dark'
);
document.querySelector(
'meta[name="theme-color"]'
).setAttribute(
'content',
theme === 'dark'
? '#171523'
: '#F8F6F2'
);
}
function toggleTheme(){
const dark = document.body.classList.contains('dark');
const next = dark ? 'light' : 'dark';
applyTheme(next);
try{
localStorage.setItem(THEME_KEY,next);
}catch(error){
console.warn('No se pudo guardar el tema');
}
}
function loadTheme(){
try{
const saved = localStorage.getItem(THEME_KEY);
const prefersDark = window.matchMedia &&
window.matchMedia(
'(prefers-color-scheme: dark)'
).matches;
applyTheme(
saved || (prefersDark ? 'dark' : 'light')
);
}catch(error){
applyTheme('light');
}
}
/* =========================================
   EXPORTAR RESPALDO
   ========================================= */
function exportData(){
const payload = {
application:'CAUCE',
version:3,
exportedAt:new Date().toISOString(),
data:activeData()
};
const blob = new Blob(
[JSON.stringify(payload,null,2)],
{type:'application/json'}
);
const url = URL.createObjectURL(blob);
const link = document.createElement('a');
const today = localDayKey(new Date());
link.href = url;
link.download =
(demoMode ? 'cauce-demo-' : 'cauce-respaldo-') +
today + '.json';
document.body.appendChild(link);
link.click();
link.remove();
setTimeout(()=>URL.revokeObjectURL(url),1000);
notify(
'Respaldo preparado',
'Se solicitó la descarga de tu archivo JSON.'
);
}
/* =========================================
   IMPORTAR RESPALDO V3
   ========================================= */
function validateImportedData(raw) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.goals) ||
      !Array.isArray(raw.events) || !Array.isArray(raw.reviews)) {
    throw new Error('El archivo no contiene la estructura de CAUCE 3.0.');
  }
  const ids = new Set();
  const str = (v, max = 4000) => typeof v === 'string' ? v.slice(0, max) : '';
  const goals = raw.goals.map(g => {
    if (!g || typeof g.id !== 'string' || !g.id || ids.has(g.id) ||
        typeof g.name !== 'string' || !g.name.trim() ||
        typeof g.target !== 'number' || !Number.isFinite(g.target) || g.target <= 0 ||
        typeof g.current !== 'number' || !Number.isFinite(g.current) || g.current < 0) {
      throw new Error('Hay metas con datos inválidos o identificadores repetidos.');
    }
    ids.add(g.id);
    return {id:g.id, name:str(g.name,120), reason:str(g.reason), target:g.target,
      current:Math.min(g.current,g.target), unit:str(g.unit,40) || '%', next:str(g.next),
      color:safeColor(g.color), createdAt:str(g.createdAt,80), updatedAt:str(g.updatedAt,80)};
  });
  if (raw.events.some(e => !e || typeof e !== 'object') ||
      raw.reviews.some(r => !r || typeof r !== 'object')) {
    throw new Error('Hay movimientos o reflexiones inválidos.');
  }
  const events = raw.events.map(e => ({id:str(e.id,200) || createId(),
    type:['create','edit','progress','recovery','review','delete'].includes(e.type) ? e.type : 'other',
    goalId:str(e.goalId,200), goalName:str(e.goalName,120), detail:str(e.detail,12000), date:str(e.date,80)}));
  const reviews = raw.reviews.map(r => ({id:str(r.id,200) || createId(), date:str(r.date,80),
    achievement:str(r.achievement), learning:str(r.learning), next:str(r.next)}));
  return {version:3, goals, events, reviews};
}
async function importData(event){
const input = event.target;
const file = input.files[0];
if(!file){
return;
}
try{
if (file.size > 10 * 1024 * 1024) throw new Error('El respaldo supera el límite de 10 MB.');
const content = await file.text();
const parsed = JSON.parse(content);
if(parsed.application !== 'CAUCE' ||
parsed.version !== 3){
throw new Error(
'Esta versión admite únicamente respaldos CAUCE 3.0.'
);
}
const imported = validateImportedData(parsed.data);
const accepted = window.confirm(
'Se reemplazarán los datos del espacio actual. ' +
'Se recomienda exportar primero un respaldo. ¿Continuar?'
);
if(!accepted){
input.value = '';
return;
}
if(demoMode){
demoData = imported;
}else{
data = imported;
saveData();
}
clearWeeklyInputs();
navigate('inicio');
notify(
'Datos importados',
'Se cargó el respaldo CAUCE 3.0.'
);
}catch(error){
notify(
'No se pudo importar',
error.message
);
}finally{
input.value = '';
}
}
/* =========================================
   RENDERIZADO GENERAL
   ========================================= */
function render(){
renderDashboard();
renderGoals();
renderSimulationOptions();
resetSimulation();
renderActivityChart();
renderHistory();
renderWeeklyReview();
}
/* =========================================
   CIERRE DE VENTANAS AL PULSAR FONDO
   ========================================= */
document.querySelectorAll('dialog')
.forEach(dialog=>{
dialog.addEventListener('click',event=>{
if(event.target === dialog){
dialog.close();
}
});
});
/* =========================================
   INICIALIZACIÓN
   ========================================= */
loadTheme();
updateSimulationLabel();
function syncRoute() {
  const view = location.hash.slice(1);
  const allowed = ['inicio','camino','simulador','recuperar','historia','semana','ajustes'];
  navigate(allowed.includes(view) ? view : 'inicio');
}
window.addEventListener('popstate', syncRoute);
window.addEventListener('hashchange', syncRoute);
document.querySelector('.skip-link').addEventListener('click', event => {
  event.preventDefault();
  $('main-content').focus();
});
syncRoute();
function clearDialogAlert(id) { $(id).querySelector('.dialog-alert')?.remove(); }
