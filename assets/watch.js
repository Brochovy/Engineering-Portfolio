const run = document.querySelector('#test-run');
document.querySelector('.watch').addEventListener('click', event => {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  run.play().catch(() => run.focus({preventScroll:true}));
});

// Restore the section after the browser puts the video back into the page.
function returnToTesting() {
  requestAnimationFrame(() => {
    if (!document.fullscreenElement && !run.webkitDisplayingFullscreen) {
      run.closest('section').scrollIntoView({block:'start', behavior:'instant'});
    }
  });
}
run.addEventListener('fullscreenchange', () => {
  if (!document.fullscreenElement) returnToTesting();
});
run.addEventListener('webkitendfullscreen', returnToTesting);
