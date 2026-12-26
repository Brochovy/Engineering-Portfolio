const run = document.querySelector('#test-run');
document.querySelector('.watch').addEventListener('click', event => {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  run.play().catch(() => run.focus({preventScroll:true}));
});
