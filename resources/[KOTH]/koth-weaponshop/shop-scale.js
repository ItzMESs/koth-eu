// Scale the shop window to the screen: the CSS sizes are made for 1920x1080,
// SCALE makes it a bit bigger than that.
(function () {
    const SCALE = 1.1;
    function fit() {
        const z = Math.min(window.innerWidth / 1920, window.innerHeight / 1080) * SCALE;
        document.querySelectorAll('.view, .rebuy-panel').forEach(el => { el.style.zoom = z; });
    }
    window.addEventListener('resize', fit);
    document.addEventListener('DOMContentLoaded', fit);
    fit();
})();
