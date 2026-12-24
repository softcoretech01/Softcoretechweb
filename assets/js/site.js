/*
 * Softcore Tech - page behaviour.
 *
 * Replaces the scripts of the old WordPress theme/plugins (jQuery, GSAP,
 * Elementor frontend, Swiper, Contact Form 7), which are no longer hosted.
 * No dependencies.
 */
(function () {
	'use strict';

	var doc = document;
	var root = doc.documentElement;
	var body = doc.body;

	function $all(selector, scope) {
		return Array.prototype.slice.call((scope || doc).querySelectorAll(selector));
	}

	function readSettings(el) {
		try {
			return JSON.parse(el.getAttribute('data-settings') || '{}');
		} catch (e) {
			return {};
		}
	}

	var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

	/* ---------- Preloader ---------- */
	function pageLoaded() {
		body.classList.add('swm-page-loaded');
	}

	// This script runs at the end of <body>, so the page is already parsed.
	// Wait for fonts (briefly) so the hero doesn't flash, but not for every image.
	if (doc.fonts && doc.fonts.ready) {
		doc.fonts.ready.then(pageLoaded);
	}
	setTimeout(pageLoaded, 800);

	/* ---------- Sticky header: shown when scrolling up past the main header ---------- */
	var sticky = doc.getElementById('swm-sticky-header');
	var mainHeader = doc.getElementById('swm-header');

	if (sticky && mainHeader) {
		var lastY = window.scrollY;
		var ticking = false;

		var updateSticky = function () {
			var y = window.scrollY;
			var pastHeader = y > mainHeader.offsetHeight + 200;
			sticky.classList.toggle('swm-sticky-visible', pastHeader && y < lastY);
			lastY = y;
			ticking = false;
		};

		window.addEventListener('scroll', function () {
			if (!ticking) {
				ticking = true;
				window.requestAnimationFrame(updateSticky);
			}
		}, { passive: true });
	}

	/* ---------- Back-to-top button ---------- */
	var btt = doc.querySelector('.swm-btt-btn');

	if (btt) {
		btt.setAttribute('role', 'button');
		btt.setAttribute('tabindex', '0');
		btt.setAttribute('aria-label', 'Back to top');

		var toTop = function () {
			window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
		};

		btt.addEventListener('click', toTop);
		btt.addEventListener('keydown', function (e) {
			if (e.key === 'Enter' || e.key === ' ') {
				e.preventDefault();
				toTop();
			}
		});

		var updateBtt = function () {
			btt.classList.toggle('is-visible', window.scrollY > window.innerHeight);
		};
		window.addEventListener('scroll', updateBtt, { passive: true });
		updateBtt();
	}

	/* ---------- Off-canvas menu ---------- */
	var openPanel = null;
	var lastTrigger = null;

	function closeOffCanvas() {
		if (!openPanel) return;
		openPanel.classList.remove('is-active');
		openPanel.setAttribute('aria-hidden', 'true');
		$all('.mk-off-canvas-overlay.is-active').forEach(function (o) {
			o.classList.remove('is-active');
		});
		body.classList.remove('mk-off-canvas-open');
		$all('.swm-off-canvas-icon[aria-expanded="true"]').forEach(function (t) {
			t.setAttribute('aria-expanded', 'false');
		});
		openPanel = null;
		if (lastTrigger) lastTrigger.focus();
	}

	function openOffCanvas(panel, trigger) {
		closeOffCanvas();
		openPanel = panel;
		lastTrigger = trigger;
		panel.classList.add('is-active');
		panel.setAttribute('aria-hidden', 'false');
		var overlay = panel.previousElementSibling;
		if (overlay && overlay.classList.contains('mk-off-canvas-overlay')) {
			overlay.classList.add('is-active');
		}
		body.classList.add('mk-off-canvas-open');
		trigger.setAttribute('aria-expanded', 'true');
		var close = panel.querySelector('.mk-off-canvas-close a');
		if (close) close.focus();
	}

	$all('.mk-off-canvas').forEach(function (panel) {
		panel.setAttribute('aria-hidden', 'true');
		panel.setAttribute('role', 'dialog');
		panel.setAttribute('aria-label', 'Menu');
	});

	$all('.swm-off-canvas-icon').forEach(function (trigger) {
		var id = (trigger.getAttribute('href') || '').replace('#', '');
		var panel = doc.querySelector('.mk-off-canvas[data-offcanvas-id="' + id + '"]');
		if (!panel) return;
		trigger.setAttribute('role', 'button');
		trigger.setAttribute('aria-label', 'Open menu');
		trigger.setAttribute('aria-expanded', 'false');
		trigger.addEventListener('click', function (e) {
			e.preventDefault();
			openOffCanvas(panel, trigger);
		});
	});

	$all('.mk-off-canvas-close a').forEach(function (btn) {
		btn.setAttribute('aria-label', 'Close menu');
		btn.addEventListener('click', function (e) {
			e.preventDefault();
			closeOffCanvas();
		});
	});

	$all('.mk-off-canvas-overlay').forEach(function (overlay) {
		overlay.addEventListener('click', closeOffCanvas);
	});

	// Following a menu link inside the panel closes it, then scrolls. The page is
	// scroll-locked while the panel is open, so the browser's own jump would be lost.
	$all('.mk-off-canvas a[href^="#"]').forEach(function (link) {
		if (link.closest('.mk-off-canvas-close')) return;
		link.addEventListener('click', function (e) {
			var hash = link.getAttribute('href');
			var target = hash.length > 1 ? doc.getElementById(hash.slice(1)) : null;
			lastTrigger = null;
			closeOffCanvas();
			e.preventDefault();
			window.requestAnimationFrame(function () {
				if (target) {
					target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
				} else {
					window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
				}
				if (history.replaceState) history.replaceState(null, '', hash);
			});
		});
	});

	doc.addEventListener('keydown', function (e) {
		if (e.key === 'Escape') closeOffCanvas();
	});

	/* ---------- Menu highlight follows the section in view ---------- */
	var spyItems = $all('.mk-nav-menu > li, .mk-ver-menu > li').map(function (li) {
		var a = li.querySelector('a');
		var href = a ? a.getAttribute('href') : '';
		var id = href && href.charAt(0) === '#' && href.length > 1 ? href.slice(1) : (href === './' ? 'home' : null);
		return { li: li, a: a, id: id };
	}).filter(function (item) {
		return item.id === 'home' || (item.id && doc.getElementById(item.id));
	});

	if (spyItems.length) {
		var spyIds = [];
		spyItems.forEach(function (item) {
			if (item.id !== 'home' && spyIds.indexOf(item.id) === -1) spyIds.push(item.id);
		});
		var spyTicking = false;

		var updateSpy = function () {
			var line = window.innerHeight * 0.35;
			var current = 'home';
			var best = -Infinity;
			spyIds.forEach(function (id) {
				var top = doc.getElementById(id).getBoundingClientRect().top;
				if (top <= line && top > best) {
					best = top;
					current = id;
				}
			});
			spyItems.forEach(function (item) {
				var active = item.id === current;
				item.li.classList.toggle('swm-m-active', active);
				if (active) item.a.setAttribute('aria-current', current === 'home' ? 'page' : 'location');
				else item.a.removeAttribute('aria-current');
			});
			spyTicking = false;
		};

		window.addEventListener('scroll', function () {
			if (!spyTicking) {
				spyTicking = true;
				window.requestAnimationFrame(updateSpy);
			}
		}, { passive: true });
		window.addEventListener('resize', updateSpy);
		updateSpy();
	}

	/* ---------- Scroll-in animations ---------- */
	var animated = $all('.mk-enable-fade-animation-fade, .mk-t-animation-text_reveal, .mk-t-animation-char');

	animated.forEach(function (el) {
		var s = readSettings(el);
		if (s['fade-from']) el.setAttribute('data-fade-from', s['fade-from']);
		var delay = s.delay != null ? s.delay : s.text_delay;
		if (delay) el.style.setProperty('--mk-delay', delay + 's');
		if (s.mk_ext_is_infinite === 'true') {
			var img = el.querySelector('img');
			if (img) img.classList.add('mk-float');
		}
	});

	if ('IntersectionObserver' in window && !reduceMotion) {
		var io = new IntersectionObserver(function (entries) {
			entries.forEach(function (entry) {
				if (entry.isIntersecting) {
					entry.target.classList.add('mk-in-view');
					io.unobserve(entry.target);
				}
			});
		}, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
		animated.forEach(function (el) { io.observe(el); });
	} else {
		animated.forEach(function (el) { el.classList.add('mk-in-view'); });
	}

	/* ---------- Image accordion ---------- */
	$all('.mk-image-accordion').forEach(function (acc) {
		acc.style.setProperty('--mk-accordion-grow', acc.getAttribute('data-grow') || 4);
		var items = $all('.mk-image-accordion-item', acc);
		items.forEach(function (item) {
			var activate = function () {
				items.forEach(function (i) { i.classList.toggle('active', i === item); });
			};
			item.addEventListener('mouseenter', activate);
			item.addEventListener('click', activate);
		});
	});

	/* ---------- Tech logo marquee: duplicate slides for a seamless loop ---------- */
	$all('.elementor-image-carousel').forEach(function (track) {
		$all('.swiper-slide', track).forEach(function (slide) {
			var copy = slide.cloneNode(true);
			copy.setAttribute('aria-hidden', 'true');
			track.appendChild(copy);
		});
	});

	/* ---------- Testimonials ---------- */
	$all('.mk-testimonials-slider-content').forEach(function (slider) {
		var slides = $all('.mk-testimonials-slider-item', slider);
		if (!slides.length) return;

		var options = {};
		try {
			options = JSON.parse(slider.getAttribute('data-options') || '{}');
		} catch (e) { /* defaults */ }

		var pagination = slider.querySelector('.swiper-pagination');
		var bullets = [];
		var current = 0;
		var timer = null;
		var delay = parseInt(options.speed, 10) || 5000;

		function show(index) {
			current = (index + slides.length) % slides.length;
			slides.forEach(function (s, i) {
				var active = i === current;
				s.classList.toggle('is-active', active);
				s.setAttribute('aria-hidden', active ? 'false' : 'true');
			});
			bullets.forEach(function (b, i) {
				b.classList.toggle('swiper-pagination-bullet-active', i === current);
				b.setAttribute('aria-current', i === current ? 'true' : 'false');
			});
		}

		function start() {
			if (reduceMotion) return;
			stop();
			timer = setInterval(function () { show(current + 1); }, delay);
		}

		function stop() {
			if (timer) clearInterval(timer);
			timer = null;
		}

		if (pagination) {
			pagination.innerHTML = '';
			slides.forEach(function (_, i) {
				var b = doc.createElement('button');
				b.type = 'button';
				b.className = 'swiper-pagination-bullet';
				b.setAttribute('aria-label', 'Show testimonial ' + (i + 1));
				b.addEventListener('click', function () {
					show(i);
					start();
				});
				pagination.appendChild(b);
				bullets.push(b);
			});
		}

		slider.addEventListener('mouseenter', stop);
		slider.addEventListener('mouseleave', start);
		show(0);
		start();
	});

	/* ---------- Contact & newsletter forms (Web3Forms / FormSubmit + Email fallback) ---------- */
	// Optional: paste your free Web3Forms access key for contact@support.softcoretech.in
	// (from https://web3forms.com) to bypass FormSubmit timeouts completely.
	var WEB3FORMS_ACCESS_KEY = '';

	function buildContactMessage(form) {
		var nameField = form.querySelector('[name="your-name"]');
		var emailField = form.querySelector('[name="your-email"]');
		var msgField = form.querySelector('[name="your-message"]');
		var parts = [];
		if (nameField && nameField.value.trim()) parts.push('Name: ' + nameField.value.trim());
		if (emailField && emailField.value.trim()) parts.push('Email: ' + emailField.value.trim());
		if (msgField && msgField.value.trim()) parts.push('Message: ' + msgField.value.trim());
		return parts.join('\n') || 'Hello Softcore Tech team,';
	}

	function renderFormFallback(output, form, detailMessage) {
		if (!output) return;
		var summary = buildContactMessage(form);
		var subjectField = form.querySelector('[name="_subject"]');
		var subject = (subjectField && subjectField.value) || 'Website Contact Message';
		var mailtoHref = 'mailto:contact@support.softcoretech.in?subject=' +
			encodeURIComponent(subject) + '&body=' + encodeURIComponent(summary);

		output.textContent = '';
		var note = doc.createElement('span');
		note.textContent = (detailMessage || 'Could not send directly right now.') + ' ';
		output.appendChild(note);

		var links = doc.createElement('span');
		links.className = 'wpcf7-fallback-links';

		var mailLink = doc.createElement('a');
		mailLink.href = mailtoHref;
		mailLink.textContent = 'Email contact@support.softcoretech.in';
		links.appendChild(mailLink);

		links.appendChild(doc.createTextNode(' · '));

		var copyBtn = doc.createElement('button');
		copyBtn.type = 'button';
		copyBtn.className = 'wpcf7-copy-btn';
		copyBtn.textContent = 'Copy Message';
		copyBtn.addEventListener('click', function () {
			if (navigator.clipboard && navigator.clipboard.writeText) {
				navigator.clipboard.writeText(summary).then(function () {
					copyBtn.textContent = 'Copied!';
					setTimeout(function () { copyBtn.textContent = 'Copy Message'; }, 1800);
				}).catch(function () { /* ignore */ });
			}
		});
		links.appendChild(copyBtn);

		output.appendChild(links);
	}

	$all('form.wpcf7-form').forEach(function (form) {
		var output = form.querySelector('.wpcf7-response-output');
		var button = form.querySelector('button[type=submit]');

		form.addEventListener('submit', function (e) {
			// Let the browser's own validation messages show first.
			if (!form.checkValidity()) return;
			if (!window.fetch || location.protocol === 'file:') return; // Plain POST fallback.

			e.preventDefault();
			var payload = {};
			new FormData(form).forEach(function (val, key) {
				payload[key] = val;
			});

			var endpoint = form.getAttribute('action').replace('formsubmit.co/', 'formsubmit.co/ajax/');
			if (WEB3FORMS_ACCESS_KEY) {
				endpoint = 'https://api.web3forms.com/submit';
				payload.access_key = WEB3FORMS_ACCESS_KEY;
				if (payload._subject) payload.subject = payload._subject;
				if (payload['your-name']) payload.name = payload['your-name'];
				if (payload['your-email']) payload.email = payload['your-email'];
				if (payload['your-message']) payload.message = payload['your-message'];
			}

			if (button) button.disabled = true;
			if (output) output.textContent = 'Sending…';

			var settled = false;
			var controller = typeof AbortController === 'function' ? new AbortController() : null;
			var timer = setTimeout(function () {
				if (settled) return;
				settled = true;
				if (controller) controller.abort();
				if (button) button.disabled = false;
				renderFormFallback(output, form, 'The mail service is currently slow or unavailable.');
			}, 6000);

			var fetchOpts = {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
					Accept: 'application/json'
				},
				body: JSON.stringify(payload)
			};
			if (controller) fetchOpts.signal = controller.signal;

			fetch(endpoint, fetchOpts)
				.then(function (res) {
					return res.text().then(function (text) {
						var data = {};
						try { data = JSON.parse(text || '{}'); } catch (err) { /* non-JSON */ }
						var ok = WEB3FORMS_ACCESS_KEY
							? (res.ok && data.success === true)
							: (res.ok && String(data.success) !== 'false');
						if (!ok) {
							var msg = data.message || 'Request failed';
							var err = new Error(msg);
							err.needsActivation = !WEB3FORMS_ACCESS_KEY && /activat/i.test(msg);
							throw err;
						}
					});
				})
				.then(function () {
					if (settled) return;
					settled = true;
					clearTimeout(timer);
					form.reset();
					if (output) output.textContent = 'Thank you! Your message has been sent.';
				})
				.catch(function (err) {
					if (settled) return;
					settled = true;
					clearTimeout(timer);
					if (err && err.needsActivation) {
						// First-time FormSubmit activation requires a standard non-AJAX POST.
						HTMLFormElement.prototype.submit.call(form);
						return;
					}
					renderFormFallback(output, form, '');
				})
				.then(function () {
					clearTimeout(timer);
					if (button) button.disabled = false;
				});
		});
	});

	/* ---------- Blog topic filter pills ---------- */
	var filterBars = $all('[data-blog-filter]');
	filterBars.forEach(function (bar) {
		var buttons = $all('.sc-filter-pill', bar);
		var targetId = bar.getAttribute('data-target');
		var grid = targetId ? doc.getElementById(targetId) : null;
		if (!grid) return;
		var cards = $all('.sc-blog-card', grid);

		buttons.forEach(function (btn) {
			btn.addEventListener('click', function () {
				var topic = btn.getAttribute('data-topic') || 'all';
				buttons.forEach(function (b) {
					var active = b === btn;
					b.classList.toggle('is-active', active);
					b.setAttribute('aria-pressed', active ? 'true' : 'false');
				});
				cards.forEach(function (card) {
					var topics = (card.getAttribute('data-topics') || '').split(/\s+/);
					var show = topic === 'all' || topics.indexOf(topic) !== -1;
					card.classList.toggle('is-hidden', !show);
				});
			});
		});
	});

	/* ---------- Footer year ---------- */
	$all('[data-current-year]').forEach(function (el) {
		el.textContent = new Date().getFullYear();
	});
})();
