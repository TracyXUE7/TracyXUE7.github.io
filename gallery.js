const el = id => document.getElementById(id);
let activeGallery;
const viewer = document.querySelector('dialog');
let current = 0;

function zoom(active) {
  const stage = el('stage');
  stage.classList.toggle('zoomed', active);
  el('zoom').textContent = active ? 'Zoom out' : 'Zoom in';
  stage.scrollLeft = (stage.scrollWidth - stage.clientWidth) / 2;
  stage.scrollTop = (stage.scrollHeight - stage.clientHeight) / 2;
}

function show(index) {
  const images = activeGallery.querySelectorAll('img');
  current = (index + images.length) % images.length;
  const img = images[current];
  el('full').src = img.src;
  el('full').alt = img.alt;
  el('counter').textContent = (current + 1) + ' / ' + images.length;
  el('caption').textContent = img.title;
  el('next').hidden = el('prev').hidden = images.length === 1;
  zoom(false);
}

el('prev').onclick = () => show(current - 1);
el('next').onclick = () => show(current + 1);
el('zoom').onclick = el('full').onclick = () => zoom(!el('stage').classList.contains('zoomed'));
el('close').onclick = () => viewer.close();
viewer.onclick = event => { if (event.target === viewer) viewer.close(); };
viewer.onkeydown = event => {
  if (event.key === 'ArrowLeft') show(current - 1);
  if (event.key === 'ArrowRight') show(current + 1);
};

// 画作和猫咪相册共用查看器，独立选择、切换和清除图片。
function makeGallery(prefix, openButtons) {
  const get = id => el(prefix + id);
  const gallery = get('gallery');
  const originals = [...gallery.querySelectorAll('img')];
  const previews = [];

  function renderGallery() {
    const works = [...originals, ...previews];
    gallery.replaceChildren();
    get('empty').hidden = works.length > 0;
    get('tools').hidden = !previews.length;
    for (const [index, img] of works.entries()) {
      const thumb = document.createElement('button');
      thumb.setAttribute('aria-label', 'View ' + (img.alt || 'artwork ' + (index + 1)));
      if (prefix && index === 0 && works.length > 1) {
        thumb.setAttribute('aria-label', 'View ' + works.length + ' photos of ' + img.alt);
      }
      thumb.append(img);
      thumb.onclick = () => {
        activeGallery = gallery;
        show(index);
        viewer.showModal();
      };
      gallery.append(thumb);
    }
  }

  // 本地预览不会上传图片。刷新页面或清除预览后，临时图片消失。
  const picker = get('files');
  for (const button of [...openButtons, get('add')]) {
    button.onclick = () => picker.click();
  }
  picker.onchange = async () => {
    const files = [...picker.files];
    picker.value = '';
    let failed = 0;
    for (const file of files) {
      if (!/^image\/(png|jpeg|webp|avif|gif)$/.test(file.type)) { failed++; continue; }
      const image = new Image();
      image.src = URL.createObjectURL(file);
      image.alt = image.title = gallery.closest('.pet')?.querySelector('h3').textContent || file.name.replace(/\.[^.]+$/, '');
      try {
        await image.decode();
        previews.push(image);
      } catch {
        URL.revokeObjectURL(image.src);
        failed++;
      }
    }
    renderGallery();
    get('status').textContent = failed ? 'Some images could not be opened. Try a JPG or PNG.' :
      prefix ? '' : 'Local preview only. Click an image to enlarge it. Refreshing clears this preview.';
  };
  get('clear').onclick = () => {
    for (const img of previews) URL.revokeObjectURL(img.src);
    if (activeGallery === gallery) el('full').removeAttribute('src');
    previews.length = 0;
    get('status').textContent = '';
    renderGallery();
  };
  renderGallery();
}

makeGallery('', document.querySelectorAll('.frames button'));
for (const pet of document.querySelectorAll('.pet')) {
  makeGallery(pet.id + '-', [pet.querySelector('.pet-pick')]);
}

const together = el('cats-together');
if (together) {
  together.querySelector('button').onclick = () => {
    activeGallery = together;
    show(0);
    viewer.showModal();
  };
}
