// Scale the shop window to the screen: the CSS sizes are made for 1920x1080,
// SCALE makes it a bit bigger than that.
(function () {
    const SCALE = 1.1;
    function fit() {
        // never wider than 94% of the screen (window is 1536px wide)
        const z = Math.min(Math.min(window.innerWidth / 1920, window.innerHeight / 1080) * SCALE, window.innerWidth * 0.94 / 1536);
        document.querySelectorAll('.view, .rebuy-panel').forEach(el => { el.style.zoom = z; });
    }
    window.addEventListener('resize', fit);
    document.addEventListener('DOMContentLoaded', fit);
    fit();
})();
