/* Paul Reap portfolio: navigation, reveal-on-scroll below the first screen, image fade-in and the map viewer. */
(function () {
    'use strict';
    var doc = document.documentElement;
    doc.classList.add('js');

    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    document.addEventListener('DOMContentLoaded', function () {
        /* Header: solid background once the page scrolls */
        var header = document.querySelector('.site-header');
        var onScroll = function () {
            if (header) header.classList.toggle('is-scrolled', window.scrollY > 24);
        };
        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });

        /* Mobile menu */
        var toggle = document.querySelector('.nav-toggle');
        var nav = document.getElementById('site-nav');
        if (toggle && nav) {
            var setOpen = function (open) {
                doc.classList.toggle('nav-open', open);
                toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
            };
            toggle.addEventListener('click', function () {
                setOpen(!doc.classList.contains('nav-open'));
            });
            nav.addEventListener('click', function (e) {
                if (e.target.closest('a')) setOpen(false);
            });
            document.addEventListener('keydown', function (e) {
                if (e.key === 'Escape') setOpen(false);
            });
        }

        /* Only what starts below the first screen waits to fade or rise in;
           everything in the first view shows as soon as it is ready. */
        var belowFirstScreen = function (el) {
            return el.getBoundingClientRect().top >= window.innerHeight;
        };
        doc.classList.add('reveal-setup');

        /* Images below the first screen fade in when they finish loading */
        if (!reduceMotion) {
            document.querySelectorAll('.map-open img, .work-card-media img').forEach(function (img) {
                if ((img.complete && img.naturalWidth) || !belowFirstScreen(img)) return;
                var done = function () { img.classList.remove('is-fading'); };
                img.classList.add('is-fading');
                img.addEventListener('load', done, { once: true });
                img.addEventListener('error', done, { once: true });
            });
        }

        /* Sections below the first screen rise in as they scroll into view */
        if (!reduceMotion && 'IntersectionObserver' in window) {
            var io = new IntersectionObserver(function (entries) {
                entries.forEach(function (entry) {
                    if (entry.isIntersecting) {
                        entry.target.classList.remove('is-pending');
                        io.unobserve(entry.target);
                    }
                });
            }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
            document.querySelectorAll('.reveal').forEach(function (el) {
                if (!belowFirstScreen(el)) return;
                el.classList.add('is-pending');
                io.observe(el);
            });
        }

        /* hide the pending items without animating them out, then turn transitions back on */
        void doc.offsetHeight;
        requestAnimationFrame(function () { doc.classList.remove('reveal-setup'); });

        /* Map viewer */
        var dialog = document.querySelector('.lightbox');
        var buttons = Array.prototype.slice.call(document.querySelectorAll('.map-open'));
        if (!dialog || !buttons.length || typeof dialog.showModal !== 'function') return;

        var stage = dialog.querySelector('.lightbox-stage');
        var bigImg = dialog.querySelector('.lightbox-image');
        var caption = dialog.querySelector('.lightbox-caption');
        var current = 0;

        var show = function (i) {
            current = (i + buttons.length) % buttons.length;
            var btn = buttons[current];
            var thumb = btn.querySelector('img');
            stage.classList.remove('is-zoomed');
            stage.scrollTo(0, 0);
            /* the short title where the caption has one, so it fits the bar */
            var title = btn.parentNode.querySelector('figcaption strong');
            caption.textContent = title ? title.textContent : thumb.alt;
            bigImg.alt = thumb.alt;
            /* show the already-loaded copy at once, then swap in the sharp one */
            bigImg.src = thumb.currentSrc || thumb.src;
            bigImg.classList.add('is-loading');
            var full = new Image();
            full.onload = function () {
                if (buttons[current] !== btn) return;
                bigImg.src = full.src;
                bigImg.classList.remove('is-loading');
            };
            full.onerror = function () { bigImg.classList.remove('is-loading'); };
            full.src = btn.getAttribute('data-full');
            /* warm the next map so arrowing through feels instant */
            var next = buttons[(current + 1) % buttons.length];
            if (next !== btn) { var pre = new Image(); pre.src = next.getAttribute('data-full'); }
        };

        buttons.forEach(function (btn, i) {
            btn.addEventListener('click', function () {
                show(i);
                dialog.showModal();
            });
        });

        dialog.querySelector('.lb-close').addEventListener('click', function () { dialog.close(); });
        dialog.querySelector('.lb-prev').addEventListener('click', function () { show(current - 1); });
        dialog.querySelector('.lb-next').addEventListener('click', function () { show(current + 1); });
        if (buttons.length < 2) {
            dialog.querySelector('.lb-prev').hidden = true;
            dialog.querySelector('.lb-next').hidden = true;
        }

        dialog.addEventListener('keydown', function (e) {
            if (e.key === 'ArrowRight') { e.preventDefault(); show(current + 1); }
            else if (e.key === 'ArrowLeft') { e.preventDefault(); show(current - 1); }
        });

        /* click the map to zoom to full size, centred on the point clicked */
        bigImg.addEventListener('click', function (e) {
            if (stage.classList.contains('is-zoomed')) {
                stage.classList.remove('is-zoomed');
                stage.scrollTo(0, 0);
                return;
            }
            var rect = bigImg.getBoundingClientRect();
            var fx = (e.clientX - rect.left) / rect.width;
            var fy = (e.clientY - rect.top) / rect.height;
            stage.classList.add('is-zoomed');
            var w = bigImg.offsetWidth, h = bigImg.offsetHeight;
            stage.scrollTo({
                left: fx * w - stage.clientWidth / 2,
                top: fy * h - stage.clientHeight / 2
            });
        });

        /* clicking the dark area around the map closes the viewer */
        stage.addEventListener('click', function (e) {
            if (e.target === stage && !stage.classList.contains('is-zoomed')) dialog.close();
        });
    });
})();
