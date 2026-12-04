const loader = document.querySelector('.page-loader');
const photo = document.querySelector('.hero .lounge img');

if (loader && photo && !photo.complete) {
  const show = setTimeout(() => { loader.hidden = false; }, 150);
  const timeout = setTimeout(finish, 4000);

  async function finish() {
    clearTimeout(show);
    clearTimeout(timeout);
    document.removeEventListener('focusin', finish);
    loader.classList.add('is-ready');
    await Promise.allSettled(loader.getAnimations().map(animation => animation.finished));
    loader.remove();
  }

  document.addEventListener('focusin', finish);
  photo.decode().then(finish, finish);
}
