document.addEventListener('DOMContentLoaded', () => {
  const ratingInput = document.querySelector('#rating');
  const ratingOutput = document.querySelector('#rating-value');

  if (ratingInput && ratingOutput) {
    const syncRating = () => {
      const value = Number(ratingInput.value);
      ratingOutput.textContent = Number.isFinite(value) ? value.toFixed(1) : '—';
    };

    ratingInput.addEventListener('input', syncRating);
    syncRating();
  }

  document.querySelectorAll('[data-reload]').forEach((button) => {
    button.addEventListener('click', () => {
      window.location.reload();
    });
  });
});
