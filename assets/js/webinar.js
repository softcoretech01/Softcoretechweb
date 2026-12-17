/*
 * Softcore Tech - webinar UPI payment & WhatsApp link handoff.
 * Update WEBINAR_CONFIG below with your WhatsApp number, UPI ID, or schedule.
 */
(function () {
	'use strict';

	var WEBINAR_CONFIG = {
		whatsappDigits: '919344308567',
		whatsappDisplay: '+91 93443 08567',
		upiId: 'umarangs@okaxis',
		payeeName: 'uma maheswari',
		amount: '99',
		webinarTitle: 'Turn Your Online Presence into Growth — Digital Marketing Webinar',
		webinarSchedule: '19 December 2026 | 6:00 PM – 7:00 PM IST'
	};

	var doc = document;

	var upiLink = 'upi://pay?pa=' + encodeURIComponent(WEBINAR_CONFIG.upiId) +
		'&pn=' + encodeURIComponent(WEBINAR_CONFIG.payeeName) +
		'&am=' + encodeURIComponent(WEBINAR_CONFIG.amount) +
		'&cu=INR' +
		'&tn=' + encodeURIComponent('Softcore Tech Webinar');

	var waMessage = [
		'Hello Softcore Tech Team,',
		'',
		'I have paid Rs. ' + WEBINAR_CONFIG.amount + ' via UPI for the webinar:',
		WEBINAR_CONFIG.webinarTitle + ' (' + WEBINAR_CONFIG.webinarSchedule + ')',
		'',
		'Attaching my payment success screenshot below. Please share the webinar meeting link.'
	].join('\n');

	var waUrl = 'https://wa.me/' + WEBINAR_CONFIG.whatsappDigits + '?text=' + encodeURIComponent(waMessage);

	function setTextAll(selector, text) {
		var nodes = doc.querySelectorAll(selector);
		for (var i = 0; i < nodes.length; i++) {
			nodes[i].textContent = text;
		}
	}

	setTextAll('[data-wa-display]', WEBINAR_CONFIG.whatsappDisplay);

	var upiLinks = doc.querySelectorAll('[data-upi-link]');
	for (var i = 0; i < upiLinks.length; i++) {
		upiLinks[i].setAttribute('href', upiLink);
	}

	var waLinkEl = doc.getElementById('webinar-wa-link');
	if (waLinkEl) {
		waLinkEl.setAttribute('href', waUrl);
	}
})();
