// Включаем отложенную загрузку до разбора нижних секций, пока браузер не запросил их фоны.
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.removeAttribute('data-defer-background');
      observer.unobserve(entry.target);
    }
  }, { rootMargin: '400px 0px' });

  document.documentElement.classList.add('defer-backgrounds');
  document.addEventListener('DOMContentLoaded', () => {
    for (const section of document.querySelectorAll('[data-defer-background]')) {
      observer.observe(section);
    }
  }, { once: true });
}
