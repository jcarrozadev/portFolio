'use strict';

const root = document.documentElement;
const themeButton = document.querySelector('.theme-toggle');
const colorMeta = document.querySelector('meta[name="theme-color"]');

function updateTheme(theme) {
  root.dataset.theme = theme;
  const dark = theme === 'dark';
  themeButton.querySelector('.theme-icon').textContent = dark ? '☀' : '☾';
  themeButton.setAttribute('aria-label', dark ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro');
  colorMeta.content = dark ? '#111418' : '#f7f8fa';
}
updateTheme(root.dataset.theme || 'dark');
themeButton.addEventListener('click', () => {
  const theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  updateTheme(theme);
  try { localStorage.setItem('jac-theme', theme); } catch { /* local files may block storage */ }
});

const menu = document.querySelector('.navigation');
const toggle = document.querySelector('.menu-toggle');
function closeMenu() {
  menu.classList.remove('is-open');
  toggle.setAttribute('aria-expanded', 'false');
  toggle.setAttribute('aria-label', 'Abrir menú');
}
toggle.addEventListener('click', () => {
  const open = menu.classList.toggle('is-open');
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
});
menu.querySelectorAll('a').forEach(a => a.addEventListener('click', closeMenu));
document.addEventListener('keydown', e => { if(e.key === 'Escape' && menu.classList.contains('is-open')) { closeMenu(); toggle.focus(); } });
document.addEventListener('click', e => {
  if(menu.classList.contains('is-open') && !menu.contains(e.target) && !toggle.contains(e.target)) closeMenu();
});

const links = [...menu.querySelectorAll('a')];
const navSections = links.map(a => document.querySelector(a.getAttribute('href'))).filter(Boolean);
let pendingScroll = false;
function updateActiveSection() {
  const activeSection = [...navSections].reverse().find(section => section.getBoundingClientRect().top <= 160);
  links.forEach(a => {
    if (activeSection && a.hash === '#' + activeSection.id) a.setAttribute('aria-current', 'location');
    else a.removeAttribute('aria-current');
  });
  pendingScroll = false;
}
window.addEventListener('scroll', () => {
  if(!pendingScroll) { pendingScroll = true; requestAnimationFrame(updateActiveSection); }
}, { passive:true });
updateActiveSection();

const projects = JSON.parse(document.querySelector('#projects-data').textContent);
const dialog = document.querySelector('#project-dialog');
const dialogImage = document.querySelector('#dialog-image');
const galleryControls = document.querySelector('#gallery-controls');
let currentProject = null;
let imageIndex = 0;
let trigger = null;
function fillList(element, items) {
  element.replaceChildren(...items.map(item => {
    const li = document.createElement('li');
    li.textContent = item;
    return li;
  }));
}
function renderImage() {
  const count = currentProject.gallery.length;
  dialogImage.src = 'assets/img/projects/' + currentProject.gallery[imageIndex];
  dialogImage.alt = currentProject.title + ' — captura ' + (imageIndex + 1);
  document.querySelector('#gallery-count').textContent = (imageIndex + 1) + ' / ' + count;
  galleryControls.hidden = count <= 1;
}
function stepImage(direction) {
  if (!currentProject || currentProject.gallery.length <= 1) return;
  imageIndex = (imageIndex + direction + currentProject.gallery.length) % currentProject.gallery.length;
  renderImage();
}
function openProject(id, opener) {
  currentProject = projects.find(p => p.id === id);
  if (!currentProject) return;
  trigger = opener;
  imageIndex = Math.max(0, currentProject.gallery.indexOf(currentProject.image));
  document.querySelector('#dialog-title').textContent = currentProject.title;
  document.querySelector('#dialog-category').textContent = currentProject.category;
  document.querySelector('#dialog-context').textContent = currentProject.context;
  document.querySelector('#dialog-status').textContent = currentProject.status;
  fillList(document.querySelector('#dialog-features'), currentProject.features);
  fillList(document.querySelector('#dialog-tech'), currentProject.tech);
  const github = document.querySelector('#dialog-code');
  if (currentProject.github) { github.href = currentProject.github; github.hidden = false; }
  else { github.removeAttribute('href'); github.hidden = true; }
  renderImage();
  dialog.showModal();
  document.body.style.overflow = 'hidden';
  dialog.scrollTop = 0;
  dialog.querySelector('.close-dialog').focus();
}
document.querySelectorAll('[data-project]').forEach(button => button.addEventListener('click', () => openProject(button.dataset.project, button)));
document.querySelector('.close-dialog').addEventListener('click', () => dialog.close());
document.querySelector('#gallery-prev').addEventListener('click', () => stepImage(-1));
document.querySelector('#gallery-next').addEventListener('click', () => stepImage(1));
dialog.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    stepImage(event.key === 'ArrowLeft' ? -1 : 1);
  }
});
dialog.addEventListener('click', event => { if(event.target === dialog) dialog.close(); });
dialog.addEventListener('close', () => {
  document.body.style.overflow = '';
  if(trigger) trigger.focus({preventScroll:true});
  trigger = null;
});

document.querySelectorAll('[data-copy]').forEach(button => {
  button.addEventListener('click', async () => {
    try {
      if(navigator.clipboard && window.isSecureContext) await navigator.clipboard.writeText(button.dataset.copy);
      else {
        const input = document.createElement('textarea');
        input.value = button.dataset.copy;
        input.style.position = 'fixed';
        input.style.opacity = '0';
        document.body.append(input);
        input.select();
        const ok = document.execCommand('copy');
        input.remove();
        if(!ok) throw new Error('No se pudo copiar');
      }
      button.textContent = 'Copiado';
      button.setAttribute('aria-label','Email copiado');
    } catch {
      button.textContent = 'Selecciona el email';
    }
    setTimeout(() => { button.textContent = 'Copiar'; button.setAttribute('aria-label','Copiar email'); }, 2200);
  });
});
