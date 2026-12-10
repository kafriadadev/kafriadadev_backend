(function () {
  var key = "kafriada:first-visit:v1";
  try {
    if (window.localStorage.getItem(key)) return;
  } catch (_) {
    return;
  }

  var markup = `<div class="first-visit-preloader is-visible is-playing" id="first-visit-preloader">
    <svg class="first-visit-preloader__logo" viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="KAFRIADA NET">
      <circle class="first-visit-preloader__shape first-visit-preloader__shape--green" pathLength="1" cx="265" cy="102" r="36" style="--draw-delay:0s" />
      <path class="first-visit-preloader__shape first-visit-preloader__shape--green" pathLength="1" style="--draw-delay:.2s" d="M125 160 Q290 150 425 90 Q370 190 265 225 Q190 240 125 160 Z" />
      <path class="first-visit-preloader__shape first-visit-preloader__shape--black" pathLength="1" style="--draw-delay:.4s" d="M190 240 L300 245 Q290 290 265 300 Q320 300 330 305 Q250 345 85 420 Q130 300 190 240 Z" />
      <path class="first-visit-preloader__shape first-visit-preloader__shape--red" pathLength="1" style="--draw-delay:.6s" d="M300 245 Q400 240 420 300 Q410 350 380 378 Q355 360 352 340 Q345 320 330 305 Q320 300 265 300 Q290 290 300 245 Z" />
      <path class="first-visit-preloader__shape first-visit-preloader__shape--black" pathLength="1" style="--draw-delay:.8s" d="M355 340 Q360 365 345 385 Q260 420 140 445 Q230 400 300 365 Q335 350 355 340 Z" />
    </svg>
  </div>`;

  document.body.insertAdjacentHTML("beforeend", markup);
  var loader = document.getElementById("first-visit-preloader");
  if (!loader) return;

  try {
    window.localStorage.setItem(key, "1");
  } catch (_) {}

  var drawTime = 2200;
  var holdTime = 700;
  var fadeTime = 600;
  var finishTimer = 0;
  var removeTimer = 0;
  var finished = false;
  var previousOverflow = document.body.style.overflow;
  document.body.style.overflow = "hidden";

  function finish() {
    if (finished) return;
    finished = true;
    window.clearTimeout(finishTimer);
    loader.classList.remove("is-playing");
    loader.classList.add("is-exiting");
    removeTimer = window.setTimeout(function () {
      document.body.style.overflow = previousOverflow;
      loader.remove();
      if (window.preloader && window.preloader.stop === finish) delete window.preloader;
    }, fadeTime);
  }

  window.preloader = { stop: finish };
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    finishTimer = window.setTimeout(finish, 450);
  } else {
    finishTimer = window.setTimeout(finish, drawTime + holdTime);
  }
})();
