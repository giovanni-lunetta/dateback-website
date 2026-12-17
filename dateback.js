// =============================================
// DateBack — main script
// =============================================

document.addEventListener('DOMContentLoaded', () => {
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  // ==========================================
  // 1. Platform detection → smart download label
  // ==========================================
  // NOTE: All Mac browsers report "Intel Mac OS X" in the UA string regardless of
  // chip (Apple Silicon or Intel), so UA alone cannot distinguish M-series from Intel.
  // Strategy: default to Apple Silicon (correct for all Macs sold since late 2020),
  // then use the Client Hints API on Chromium browsers to detect Intel specifically.
  const DL_LABEL_IDS = ['hero-dl-label', 'pricing-dl-label', 'nav-dl-label', 'mobile-dl-label'];

  function setDownloadLabel(label) {
    DL_LABEL_IDS.forEach(id => {
      const el = document.getElementById(id);
      if (el) el.textContent = label;
    });
  }

  const ua = navigator.userAgent;
  if (/Win/i.test(ua)) {
    setDownloadLabel('Download for Windows');
  } else if (/Macintosh|Mac OS X/i.test(ua)) {
    // Default to Apple Silicon — the correct chip for most Macs since late 2020.
    setDownloadLabel('Download for Mac — Apple Silicon');
    // On Chromium-based browsers, the Client Hints API can confirm Intel (x86).
    // Safari and Firefox do not expose this API, so we keep the Apple Silicon default.
    if (navigator.userAgentData) {
      navigator.userAgentData.getHighEntropyValues(['architecture']).then(hint => {
        if (hint.architecture === 'x86') {
          setDownloadLabel('Download for Mac — Intel');
        }
      }).catch(() => {});
    }
  }

  // ==========================================
  // 2. Nav active link highlighting
  // ==========================================
  const nav = document.getElementById('nav');
  const navLinks = nav ? nav.querySelectorAll('.nav-links a') : [];
  const sections = document.querySelectorAll('section[id]');

  if (navLinks.length > 0 && sections.length > 0 && 'IntersectionObserver' in window) {
    const sectionObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const id = entry.target.getAttribute('id');
          navLinks.forEach(link => {
            link.classList.toggle('active', link.getAttribute('href') === '#' + id);
          });
        }
      });
    }, { rootMargin: '-20% 0px -60% 0px', threshold: 0 });

    sections.forEach(s => sectionObserver.observe(s));
  }

  // ==========================================
  // 3. Mobile menu toggle
  // ==========================================
  const hamburger = document.querySelector('.nav-hamburger');
  const mobileMenu = document.querySelector('.nav-mobile-menu');

  function closeMobileMenu({ restoreFocus = false } = {}) {
    if (!mobileMenu || !hamburger) return;
    const wasOpen = mobileMenu.classList.contains('open');
    mobileMenu.classList.remove('open');
    hamburger.classList.remove('open');
    hamburger.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
    if (restoreFocus && wasOpen) hamburger.focus();
  }

  if (hamburger && mobileMenu) {
    hamburger.addEventListener('click', () => {
      const isOpen = mobileMenu.classList.contains('open');
      if (isOpen) {
        closeMobileMenu();
      } else {
        mobileMenu.classList.add('open');
        hamburger.classList.add('open');
        hamburger.setAttribute('aria-expanded', 'true');
        document.body.style.overflow = 'hidden';
      }
    });

    mobileMenu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => closeMobileMenu()));

    document.addEventListener('click', e => {
      if (mobileMenu.classList.contains('open') &&
          !mobileMenu.contains(e.target) &&
          !hamburger.contains(e.target)) {
        closeMobileMenu();
      }
    });
  }

  // ==========================================
  // 4. Smooth scroll + focus management for skip-link and in-page anchors
  // ==========================================
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function(e) {
      const id = this.getAttribute('href');
      if (!id || id === '#') return;
      const target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      const top = target.getBoundingClientRect().top + window.scrollY - 80;
      const behavior = reducedMotionQuery.matches ? 'auto' : 'smooth';
      window.scrollTo({ top: Math.max(0, top), behavior });
      if (!target.hasAttribute('tabindex')) {
        target.setAttribute('tabindex', '-1');
      }
      target.focus({ preventScroll: true });
      history.pushState(null, '', id);
    });
  });

  // ==========================================
  // 5. Other-platforms dropdown
  // ==========================================
  const openDropdownClosers = [];

  function initOtherPlatforms(toggleId, menuId) {
    const btn  = document.getElementById(toggleId);
    const menu = document.getElementById(menuId);
    if (!btn || !menu) return;

    function closeMenu({ restoreFocus = false } = {}) {
      if (!menu.classList.contains('open')) return;
      menu.classList.remove('open');
      btn.setAttribute('aria-expanded', 'false');
      btn.textContent = 'Other platforms ↓';
      if (restoreFocus) btn.focus();
    }

    openDropdownClosers.push(closeMenu);

    btn.addEventListener('click', e => {
      e.stopPropagation();
      const isOpen = menu.classList.toggle('open');
      btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      btn.textContent = isOpen ? 'Fewer options ↑' : 'Other platforms ↓';
    });

    document.addEventListener('click', e => {
      if (!menu.contains(e.target) && e.target !== btn) {
        closeMenu();
      }
    });
  }
  initOtherPlatforms('other-platforms-toggle', 'other-platforms-menu');
  initOtherPlatforms('pricing-other-toggle', 'pricing-other-menu');

  // ==========================================
  // 6. Proof toggle (date before/after)
  // ==========================================
  const proofBtns    = document.querySelectorAll('.proof-btn');
  const proofWithout = document.getElementById('proof-without');
  const proofWith    = document.getElementById('proof-with');

  if (proofBtns.length > 0 && proofWithout && proofWith) {
    proofBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        proofBtns.forEach(b => {
          const active = b === btn;
          b.classList.toggle('active', active);
          b.setAttribute('aria-pressed', active ? 'true' : 'false');
        });
        const state = btn.dataset.state;
        if (state === 'with') {
          proofWithout.classList.add('hidden');
          proofWith.classList.remove('hidden');
        } else {
          proofWith.classList.add('hidden');
          proofWithout.classList.remove('hidden');
        }
      });
    });
  }

  // ==========================================
  // 7. Hero app screenshot carousel
  // ==========================================
  const appFrame    = document.querySelector('.app-frame');
  const screenshots = document.querySelectorAll('.app-screenshot');
  const ssDots      = document.querySelectorAll('.ss-dot');
  let ssIndex = 0;
  let ssTimer = null;

  function showScreenshot(idx) {
    screenshots.forEach((s, i) => {
      s.classList.toggle('active', i === idx);
      s.style.opacity = i === idx ? '1' : '0';
      s.style.position = i === idx ? 'relative' : 'absolute';
    });
    ssDots.forEach((d, i) => {
      const active = i === idx;
      d.classList.toggle('active', active);
      d.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    ssIndex = idx;
  }

  function advanceScreenshot() {
    showScreenshot((ssIndex + 1) % screenshots.length);
  }

  function stopAutoplay() {
    if (ssTimer !== null) {
      clearInterval(ssTimer);
      ssTimer = null;
    }
  }

  function startAutoplay() {
    stopAutoplay();
    if (reducedMotionQuery.matches) return;
    ssTimer = setInterval(advanceScreenshot, 4000);
  }

  if (screenshots.length > 0) {
    showScreenshot(0);
    startAutoplay();

    ssDots.forEach((dot, i) => {
      dot.addEventListener('click', () => {
        stopAutoplay();
        showScreenshot(i);
        startAutoplay();
      });
    });

    if (appFrame) {
      appFrame.addEventListener('mouseenter', stopAutoplay);
      appFrame.addEventListener('mouseleave', startAutoplay);
      appFrame.addEventListener('focusin', stopAutoplay);
      appFrame.addEventListener('focusout', e => {
        if (!appFrame.contains(e.relatedTarget)) startAutoplay();
      });
    }

    if (typeof reducedMotionQuery.addEventListener === 'function') {
      reducedMotionQuery.addEventListener('change', () => {
        if (reducedMotionQuery.matches) stopAutoplay();
        else startAutoplay();
      });
    }
  }

  // ==========================================
  // 8. Mobile sticky CTA — hide when hero/pricing visible
  // ==========================================
  const stickyCta = document.getElementById('mobile-sticky-cta');
  if (stickyCta && 'IntersectionObserver' in window) {
    const heroEl    = document.querySelector('.hero');
    const pricingEl = document.getElementById('pricing');
    const visibleTargets = new Set();

    const hideObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) visibleTargets.add(entry.target);
        else visibleTargets.delete(entry.target);
      });
      stickyCta.style.display = visibleTargets.size > 0 ? 'none' : '';
    }, { threshold: 0.2 });

    if (heroEl)    hideObserver.observe(heroEl);
    if (pricingEl) hideObserver.observe(pricingEl);
  }

  // ==========================================
  // 9. Focus trap helper (filters non-visible elements)
  // ==========================================
  function isElementVisible(el) {
    if (!el || el.disabled || el.hidden) return false;
    if (el.getAttribute('aria-hidden') === 'true') return false;
    if (el.offsetParent === null && getComputedStyle(el).position !== 'fixed') return false;
    const style = getComputedStyle(el);
    return style.display !== 'none' && style.visibility !== 'hidden';
  }

  function trapFocus(e, container) {
    const focusable = Array.from(container.querySelectorAll(
      'button, input, textarea, select, a[href], [tabindex]:not([tabindex="-1"])'
    )).filter(isElementVisible);
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last  = focusable[focusable.length - 1];
    if (e.shiftKey) {
      if (document.activeElement === first || !container.contains(document.activeElement)) {
        e.preventDefault();
        last.focus();
      }
    } else {
      if (document.activeElement === last || !container.contains(document.activeElement)) {
        e.preventDefault();
        first.focus();
      }
    }
  }

  // ==========================================
  // 10. Lightbox for export step images
  // ==========================================
  const lightbox = document.getElementById('lightbox');
  const lbImg    = document.getElementById('lb-img');
  const lbClose  = document.getElementById('lb-close');
  let lbTriggerEl = null;

  function openLightbox(src, alt, triggerEl) {
    if (!lightbox || !lbImg) return;
    lbTriggerEl = triggerEl || document.activeElement;
    lbImg.src = src;
    lbImg.alt = alt || 'Enlarged view';
    lightbox.classList.add('open');
    document.body.style.overflow = 'hidden';
    if (lbClose) lbClose.focus();
  }

  function closeLightbox() {
    if (!lightbox || !lbImg) return;
    lightbox.classList.remove('open');
    document.body.style.overflow = '';
    lbImg.src = '';
    if (lbTriggerEl && typeof lbTriggerEl.focus === 'function') {
      lbTriggerEl.focus();
    }
    lbTriggerEl = null;
  }

  document.querySelectorAll('.export-step-img-btn').forEach(btn => {
    const img = btn.querySelector('img');
    if (!img) return;
    btn.addEventListener('click', () => openLightbox(img.src, img.alt, btn));
  });

  if (lbClose) lbClose.addEventListener('click', closeLightbox);
  if (lightbox) {
    lightbox.addEventListener('click', e => {
      if (e.target === lightbox) closeLightbox();
    });
  }

  // ==========================================
  // 11. Contact modal
  // ==========================================
  let contactTriggerEl = null;
  let contactAutoCloseTimer = null;

  function clearContactAutoClose() {
    if (contactAutoCloseTimer !== null) {
      clearTimeout(contactAutoCloseTimer);
      contactAutoCloseTimer = null;
    }
  }

  function openContactModal(subject, triggerEl) {
    const modal = document.getElementById('contactModal');
    if (!modal) return;
    clearContactAutoClose();
    contactTriggerEl = triggerEl || document.activeElement;
    modal.classList.add('show');
    document.body.style.overflow = 'hidden';
    const form = document.getElementById('contactForm');
    if (form) form.reset();
    const successEl = document.getElementById('contactSuccess');
    const errorEl   = document.getElementById('contactError');
    if (successEl) successEl.style.display = 'none';
    if (errorEl)   errorEl.style.display = 'none';
    if (subject) {
      const sf = document.getElementById('contact-subject');
      if (sf) sf.value = subject;
    }
    const firstFocusable = Array.from(
      modal.querySelectorAll('button, input, textarea, [tabindex]:not([tabindex="-1"])')
    ).find(isElementVisible);
    if (firstFocusable) firstFocusable.focus();
  }

  function closeContactModal() {
    const modal = document.getElementById('contactModal');
    if (!modal) return;
    clearContactAutoClose();
    modal.classList.remove('show');
    document.body.style.overflow = '';
    if (contactTriggerEl && typeof contactTriggerEl.focus === 'function') {
      contactTriggerEl.focus();
    }
    contactTriggerEl = null;
  }

  document.addEventListener('click', e => {
    const opener = e.target.closest('[data-action="open-contact"]');
    if (opener) {
      const modal = document.getElementById('contactModal');
      if (!modal) return;
      e.preventDefault();
      openContactModal(opener.dataset.subject || '', opener);
      return;
    }
    const closer = e.target.closest('[data-action="close-contact"]');
    if (closer) { e.preventDefault(); closeContactModal(); return; }
    const modal = document.getElementById('contactModal');
    if (modal && e.target === modal) closeContactModal();
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if (lightbox && lightbox.classList.contains('open')) {
        closeLightbox();
        return;
      }
      const modal = document.getElementById('contactModal');
      if (modal && modal.classList.contains('show')) {
        closeContactModal();
        return;
      }
      if (mobileMenu && mobileMenu.classList.contains('open')) {
        closeMobileMenu({ restoreFocus: true });
        return;
      }
      openDropdownClosers.forEach(close => close({ restoreFocus: true }));
      return;
    }

    if (e.key === 'Tab') {
      const modal = document.getElementById('contactModal');
      if (modal && modal.classList.contains('show')) {
        trapFocus(e, modal);
        return;
      }
      if (lightbox && lightbox.classList.contains('open')) {
        trapFocus(e, lightbox);
      }
    }
  });

  const contactForm = document.getElementById('contactForm');
  if (contactForm) {
    contactForm.addEventListener('submit', async e => {
      e.preventDefault();
      clearContactAutoClose();
      const submitBtn  = document.getElementById('contactSubmit');
      const successMsg = document.getElementById('contactSuccess');
      const errorMsg   = document.getElementById('contactError');
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Sending…';
      }
      if (successMsg) successMsg.style.display = 'none';
      if (errorMsg)   errorMsg.style.display = 'none';
      try {
        const formData = new FormData(contactForm);
        const response = await fetch('/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams(formData).toString()
        });
        if (response.ok) {
          if (successMsg) successMsg.style.display = 'block';
          contactForm.reset();
          contactAutoCloseTimer = setTimeout(closeContactModal, 3000);
        } else if (errorMsg) {
          errorMsg.style.display = 'block';
        }
      } catch {
        if (errorMsg) errorMsg.style.display = 'block';
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = 'Send Message';
        }
      }
    });
  }
}); // end DOMContentLoaded
