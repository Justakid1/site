'use strict';

/**
 * Shared High-Craft Interaction & Motion Engine
 * Implements all 10 tactile transitions:
 *  1) Toggle squash          6) Button to progress
 *  2) Hold to confirm        7) Origin aware menu
 *  3) Magnetic button        8) Search expand
 *  4) Tap pill glide         9) Velocity tilt
 *  5) Skeleton handoff      10) Liquid heart
 */
window.ShelfMotion = (() => {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function formatBytes(bytes) {
    const n = Number(bytes) || 0;
    if (n < 1024) return `${n} B`;
    const units = ['KB', 'MB', 'GB', 'TB'];
    let val = n / 1024;
    let i = 0;
    while (val >= 1024 && i < units.length - 1) {
      val /= 1024;
      i += 1;
    }
    return `${val >= 100 ? val.toFixed(0) : val >= 10 ? val.toFixed(1) : val.toFixed(2)} ${units[i]}`;
  }

  // -------------------------------------------------------------------------
  // 1) Toggle squash
  // -------------------------------------------------------------------------
  function animateSquashToggle(btn, isOn) {
    btn.classList.toggle('is-on', isOn);
    btn.setAttribute('aria-pressed', String(isOn));
    if (prefersReduced) return;
    btn.classList.remove('anim-on', 'anim-off');
    void btn.offsetWidth; // restart keyframe
    btn.classList.add(isOn ? 'anim-on' : 'anim-off');
  }

  function bindSquashPress(root = document) {
    root.querySelectorAll('.squash-toggle').forEach((btn) => {
      if (btn.dataset.squashBound) return;
      btn.dataset.squashBound = '1';
      btn.addEventListener('pointerdown', () => btn.classList.add('is-pressing'));
      const release = () => btn.classList.remove('is-pressing');
      btn.addEventListener('pointerup', release);
      btn.addEventListener('pointerleave', release);
      btn.addEventListener('pointercancel', release);
    });
  }

  // -------------------------------------------------------------------------
  // 2) Hold to confirm
  // -------------------------------------------------------------------------
  function attachHoldConfirm(btn, { durationMs = 1050, label = 'Hold to delete', holdingLabel = 'Keep holding…', onConfirm }) {
    if (!btn || btn.dataset.holdBound) return;
    btn.dataset.holdBound = '1';
    btn.classList.add('btn-hold');
    btn.innerHTML = `<span class="hold-fill"></span><span class="hold-label">${label}</span>`;

    const fillEl = btn.querySelector('.hold-fill');
    const labelEl = btn.querySelector('.hold-label');

    let rafId = null;
    let startTime = 0;
    let holding = false;
    let confirmed = false;

    function resetVisual() {
      cancelAnimationFrame(rafId);
      holding = false;
      btn.classList.remove('is-holding');
      fillEl.style.transition = 'transform 0.24s cubic-bezier(0.22, 1, 0.36, 1)';
      fillEl.style.transform = 'scaleX(0)';
      if (!confirmed) labelEl.textContent = label;
    }

    function step(now) {
      if (!holding) return;
      const progress = Math.min(1, (now - startTime) / durationMs);
      fillEl.style.transform = `scaleX(${progress})`;
      if (progress >= 1) {
        holding = false;
        confirmed = true;
        btn.classList.remove('is-holding');
        btn.classList.add('is-confirmed');
        labelEl.textContent = 'Confirmed';
        if (navigator.vibrate) {
          try { navigator.vibrate(18); } catch {}
        }
        Promise.resolve(onConfirm && onConfirm()).finally(() => {
          setTimeout(() => {
            confirmed = false;
            btn.classList.remove('is-confirmed');
            resetVisual();
          }, 500);
        });
        return;
      }
      rafId = requestAnimationFrame(step);
    }

    function startHold(e) {
      if (confirmed || btn.disabled) return;
      if (e.type === 'keydown' && e.repeat) return;
      if (e.type === 'keydown' && e.key !== ' ' && e.key !== 'Enter') return;
      if (e.type === 'pointerdown' && e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      holding = true;
      startTime = performance.now();
      fillEl.style.transition = 'none';
      btn.classList.add('is-holding');
      labelEl.textContent = holdingLabel;
      rafId = requestAnimationFrame(step);
    }

    function cancelHold() {
      if (!holding) return;
      resetVisual();
    }

    btn.addEventListener('pointerdown', startHold);
    btn.addEventListener('pointerup', cancelHold);
    btn.addEventListener('pointerleave', cancelHold);
    btn.addEventListener('pointercancel', cancelHold);
    btn.addEventListener('keydown', startHold);
    btn.addEventListener('keyup', cancelHold);
    btn.addEventListener('blur', cancelHold);
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
    });
  }

  // -------------------------------------------------------------------------
  // 3) Magnetic button
  // -------------------------------------------------------------------------
  function bindMagneticButtons(root = document, strength = 0.24) {
    if (prefersReduced) return;
    root.querySelectorAll('[data-magnetic]').forEach((btn) => {
      if (btn.dataset.magBound) return;
      btn.dataset.magBound = '1';
      let raf = null;
      let tx = 0;
      let ty = 0;

      btn.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse' || btn.disabled) return;
        const rect = btn.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const dx = (e.clientX - cx) * strength;
        const dy = (e.clientY - cy) * strength;
        tx = Math.max(-9, Math.min(9, dx));
        ty = Math.max(-6, Math.min(6, dy));
        if (!raf) {
          raf = requestAnimationFrame(() => {
            btn.style.transition = 'transform 0.12s ease-out, background-color 0.18s ease, border-color 0.18s ease';
            btn.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0)`;
            raf = null;
          });
        }
      });

      btn.addEventListener('pointerleave', () => {
        cancelAnimationFrame(raf);
        raf = null;
        btn.style.transition = 'transform 0.42s cubic-bezier(0.34, 1.56, 0.64, 1), background-color 0.18s ease, border-color 0.18s ease';
        btn.style.transform = 'translate3d(0, 0, 0)';
      });
    });
  }

  // -------------------------------------------------------------------------
  // 4) Tap pill glide
  // -------------------------------------------------------------------------
  function createPillGlider(trackEl) {
    if (!trackEl) return { update: () => {} };
    let indicator = trackEl.querySelector('.glide-indicator');
    if (!indicator) {
      indicator = document.createElement('span');
      indicator.className = 'glide-indicator';
      indicator.setAttribute('aria-hidden', 'true');
      trackEl.prepend(indicator);
    }

    function update(instant = false) {
      const active = trackEl.querySelector('.glide-pill.active');
      if (!active) {
        indicator.style.width = '0px';
        return;
      }
      if (instant) indicator.style.transition = 'none';
      const x = active.offsetLeft;
      const w = active.offsetWidth;
      indicator.style.width = `${w}px`;
      indicator.style.transform = `translateX(${x}px)`;
      if (instant) {
        void indicator.offsetWidth;
        indicator.style.transition = '';
      }
    }

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(() => update(true));
      ro.observe(trackEl);
    } else {
      window.addEventListener('resize', () => update(true));
    }

    requestAnimationFrame(() => update(true));
    return { update };
  }

  // -------------------------------------------------------------------------
  // 5) Skeleton handoff
  // -------------------------------------------------------------------------
  function renderSkeletonGrid(container, count = 6) {
    container.innerHTML = Array.from({ length: count })
      .map(
        () => `
        <div class="skeleton-card" aria-hidden="true">
          <div class="skel-row">
            <div class="skel skel-icon"></div>
            <div style="flex:1">
              <div class="skel skel-title"></div>
              <div class="skel skel-sub"></div>
            </div>
          </div>
          <div class="skel skel-line" style="width:92%"></div>
          <div class="skel skel-line" style="width:66%"></div>
          <div class="skel-row" style="justify-content:space-between;padding-top:10px;border-top:1px solid var(--line)">
            <div class="skel skel-btn"></div>
            <div class="skel skel-line" style="width:48px;height:28px;border-radius:999px"></div>
          </div>
        </div>
      `
      )
      .join('');
  }

  // -------------------------------------------------------------------------
  // 6) Button to progress (real streamed download!)
  // -------------------------------------------------------------------------
  async function runDownloadWithButtonProgress(btn, url, fallbackFilename, onComplete) {
    if (!btn || btn.dataset.busy === '1') return;
    btn.dataset.busy = '1';

    let fillEl = btn.querySelector('.btn-fill');
    let labelEl = btn.querySelector('.btn-label');
    if (!fillEl) {
      fillEl = document.createElement('span');
      fillEl.className = 'btn-fill';
      btn.prepend(fillEl);
    }
    if (!labelEl) {
      const inner = btn.innerHTML;
      btn.innerHTML = `<span class="btn-fill"></span><span class="btn-label">${inner}</span>`;
      fillEl = btn.querySelector('.btn-fill');
      labelEl = btn.querySelector('.btn-label');
    }
    const originalHTML = labelEl.innerHTML;
    btn.classList.add('is-loading');
    fillEl.style.width = '4%';
    labelEl.textContent = 'Starting…';

    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`Download failed (${res.status})`);

      const disposition = res.headers.get('content-disposition') || '';
      const utf8Match = /filename\*=UTF-8''([^;]+)/i.exec(disposition);
      const asciiMatch = /filename="([^"]+)"/i.exec(disposition);
      const filename = utf8Match
        ? decodeURIComponent(utf8Match[1])
        : asciiMatch
        ? asciiMatch[1]
        : fallbackFilename || 'download.bin';

      const total = Number(res.headers.get('content-length')) || 0;
      const chunks = [];
      let received = 0;

      if (res.body && res.body.getReader) {
        const reader = res.body.getReader();
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          chunks.push(value);
          received += value.byteLength;
          if (total > 0) {
            const pct = Math.max(4, Math.min(100, Math.round((received / total) * 100)));
            fillEl.style.width = `${pct}%`;
            labelEl.textContent = `${pct}% · ${formatBytes(received)}`;
          } else {
            fillEl.style.width = '65%';
            labelEl.textContent = formatBytes(received);
          }
        }
      } else {
        chunks.push(new Uint8Array(await res.arrayBuffer()));
      }

      const blob = new Blob(chunks, { type: res.headers.get('content-type') || 'application/octet-stream' });
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(blobUrl), 4000);

      btn.classList.remove('is-loading');
      btn.classList.add('is-done');
      labelEl.innerHTML = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline class="check-draw" points="20 6 9 17 4 12"/></svg><span>Saved</span>`;
      if (onComplete) onComplete(filename);
    } catch (err) {
      btn.classList.remove('is-loading');
      labelEl.textContent = 'Failed';
      throw err;
    } finally {
      setTimeout(() => {
        btn.classList.remove('is-loading', 'is-done');
        fillEl.style.width = '0%';
        labelEl.innerHTML = originalHTML;
        btn.dataset.busy = '0';
      }, 1600);
    }
  }

  // -------------------------------------------------------------------------
  // 7) Origin aware menu
  // -------------------------------------------------------------------------
  let openMenuEl = null;
  let openTriggerEl = null;

  function closeOriginMenu() {
    if (!openMenuEl) return;
    openMenuEl.classList.remove('is-open');
    if (openTriggerEl) openTriggerEl.setAttribute('aria-expanded', 'false');
    openMenuEl = null;
    openTriggerEl = null;
  }

  function toggleOriginMenu(triggerEl, menuEl, align = 'end') {
    if (openMenuEl === menuEl) {
      closeOriginMenu();
      return;
    }
    closeOriginMenu();

    menuEl.classList.remove('hidden');
    const triggerRect = triggerEl.getBoundingClientRect();
    const menuWidth = menuEl.offsetWidth || 200;
    const menuHeight = menuEl.offsetHeight || 160;

    const spaceBelow = window.innerHeight - triggerRect.bottom;
    const openUp = spaceBelow < menuHeight + 16 && triggerRect.top > menuHeight + 16;

    let left = align === 'end' ? triggerRect.right - menuWidth : triggerRect.left;
    left = Math.max(12, Math.min(window.innerWidth - menuWidth - 12, left));
    const top = openUp ? triggerRect.top - menuHeight - 8 : triggerRect.bottom + 8;

    const originX = triggerRect.left + triggerRect.width / 2 - left;
    const originY = openUp ? menuHeight + 6 : -6;

    menuEl.style.left = `${left}px`;
    menuEl.style.top = `${top}px`;
    menuEl.style.transformOrigin = `${Math.max(12, Math.min(menuWidth - 12, originX))}px ${originY}px`;

    triggerEl.setAttribute('aria-expanded', 'true');
    requestAnimationFrame(() => menuEl.classList.add('is-open'));
    openMenuEl = menuEl;
    openTriggerEl = triggerEl;
  }

  document.addEventListener('click', (e) => {
    if (!openMenuEl) return;
    if (openMenuEl.contains(e.target) || (openTriggerEl && openTriggerEl.contains(e.target))) return;
    closeOriginMenu();
  });
  window.addEventListener('resize', closeOriginMenu);
  window.addEventListener('scroll', closeOriginMenu, { passive: true });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeOriginMenu();
  });

  // -------------------------------------------------------------------------
  // 8) Search expand
  // -------------------------------------------------------------------------
  function bindExpandableSearch(wrapEl, inputEl, clearBtnEl, onChange) {
    if (!wrapEl || !inputEl) return;
    const btn = wrapEl.querySelector('.search-expand-btn');

    function expand() {
      wrapEl.classList.add('is-expanded');
      setTimeout(() => inputEl.focus(), 60);
    }

    function syncValue() {
      wrapEl.classList.toggle('has-value', inputEl.value.trim().length > 0);
    }

    wrapEl.addEventListener('click', (e) => {
      if (e.target === clearBtnEl) return;
      if (!wrapEl.classList.contains('is-expanded')) expand();
    });
    if (btn) {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!wrapEl.classList.contains('is-expanded')) expand();
        else inputEl.focus();
      });
    }
    inputEl.addEventListener('focus', () => wrapEl.classList.add('is-expanded'));
    inputEl.addEventListener('blur', () => {
      setTimeout(() => {
        if (!inputEl.value.trim() && document.activeElement !== inputEl) {
          wrapEl.classList.remove('is-expanded');
        }
      }, 120);
    });
    inputEl.addEventListener('input', () => {
      syncValue();
      if (onChange) onChange(inputEl.value.trim());
    });
    if (clearBtnEl) {
      clearBtnEl.addEventListener('click', (e) => {
        e.stopPropagation();
        inputEl.value = '';
        syncValue();
        if (onChange) onChange('');
        inputEl.focus();
      });
    }
    document.addEventListener('keydown', (e) => {
      if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) {
        const modalOpen = [...document.querySelectorAll('.modal-backdrop')].some((m) => !m.classList.contains('hidden'));
        if (!modalOpen) {
          e.preventDefault();
          expand();
        }
      }
    });
    syncValue();
  }

  // -------------------------------------------------------------------------
  // 9) Velocity tilt
  // -------------------------------------------------------------------------
  function bindVelocityTilt(root = document, selector = '.app-card') {
    if (prefersReduced) return;
    root.querySelectorAll(selector).forEach((card) => {
      if (card.dataset.tiltBound) return;
      card.dataset.tiltBound = '1';

      let lastX = null;
      let lastY = null;
      let lastT = null;
      let targetRx = 0;
      let targetRy = 0;
      let rx = 0;
      let ry = 0;
      let rafId = null;

      function tick() {
        rx += (targetRx - rx) * 0.16;
        ry += (targetRy - ry) * 0.16;
        // Decay velocity-driven tilt naturally toward flat
        targetRx *= 0.86;
        targetRy *= 0.86;

        if (Math.abs(rx) < 0.04 && Math.abs(ry) < 0.04 && Math.abs(targetRx) < 0.04 && Math.abs(targetRy) < 0.04) {
          card.style.transform = '';
          rafId = null;
          return;
        }
        card.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
        rafId = requestAnimationFrame(tick);
      }

      card.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse') return;
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--sheen-x', `${e.clientX - rect.left}px`);
        card.style.setProperty('--sheen-y', `${e.clientY - rect.top}px`);
        card.style.setProperty('--sheen-o', '1');

        const now = performance.now();
        if (lastX !== null && lastT !== null) {
          const dt = Math.max(8, now - lastT);
          const vx = (e.clientX - lastX) / dt; // px/ms
          const vy = (e.clientY - lastY) / dt;
          // Combine pointer velocity impulse + subtle position bias
          targetRy = Math.max(-7, Math.min(7, vx * 4.2 + ((e.clientX - rect.left) / rect.width - 0.5) * 2.2));
          targetRx = Math.max(-6, Math.min(6, -vy * 4.2 - ((e.clientY - rect.top) / rect.height - 0.5) * 2));
        }
        lastX = e.clientX;
        lastY = e.clientY;
        lastT = now;
        if (!rafId) rafId = requestAnimationFrame(tick);
      });

      card.addEventListener('pointerleave', () => {
        lastX = null;
        lastY = null;
        lastT = null;
        targetRx = 0;
        targetRy = 0;
        card.style.setProperty('--sheen-o', '0');
        if (!rafId) rafId = requestAnimationFrame(tick);
      });
    });
  }

  // -------------------------------------------------------------------------
  // 10) Liquid heart SVG + droplet burst
  // -------------------------------------------------------------------------
  let heartClipSeq = 0;
  function createHeartMarkup(liked, count, showCount = true) {
    heartClipSeq += 1;
    const clipId = `hl-${heartClipSeq}`;
    return `
      <svg class="heart-svg" viewBox="0 0 24 24" aria-hidden="true">
        <defs>
          <clipPath id="${clipId}">
            <path d="M12 20.6s-7.4-4.7-9.6-9C.6 8.1 2.7 4.4 6.5 4.4c2.1 0 3.7 1.1 5.5 3.1 1.8-2 3.4-3.1 5.5-3.1 3.8 0 5.9 3.7 4.1 7.2-2.2 4.3-9.6 9-9.6 9z"/>
          </clipPath>
        </defs>
        <g clip-path="url(#${clipId})">
          <path class="heart-liquid" d="M-2 7 Q4 3 10 7 T22 7 T30 7 L30 24 L-2 24 Z" fill="currentColor"/>
        </g>
        <path d="M12 20.6s-7.4-4.7-9.6-9C.6 8.1 2.7 4.4 6.5 4.4c2.1 0 3.7 1.1 5.5 3.1 1.8-2 3.4-3.1 5.5-3.1 3.8 0 5.9 3.7 4.1 7.2-2.2 4.3-9.6 9-9.6 9z"
              fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>
      </svg>
      ${showCount ? `<span class="heart-count">${count}</span>` : ''}
    `;
  }

  function triggerHeartBurst(btn) {
    if (prefersReduced) return;
    const vectors = [
      [-14, -14],
      [0, -18],
      [14, -14],
      [-18, 0],
      [18, 0],
      [-11, 13],
      [11, 13],
    ];
    vectors.forEach(([dx, dy]) => {
      const dot = document.createElement('span');
      dot.className = 'heart-burst-drop';
      dot.style.setProperty('--dx', `${dx}px`);
      dot.style.setProperty('--dy', `${dy}px`);
      btn.appendChild(dot);
      setTimeout(() => dot.remove(), 580);
    });
  }

  return {
    formatBytes,
    animateSquashToggle,
    bindSquashPress,
    attachHoldConfirm,
    bindMagneticButtons,
    createPillGlider,
    renderSkeletonGrid,
    runDownloadWithButtonProgress,
    toggleOriginMenu,
    closeOriginMenu,
    bindExpandableSearch,
    bindVelocityTilt,
    createHeartMarkup,
    triggerHeartBurst,
  };
})();
