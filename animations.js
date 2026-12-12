
/*
 * BALAJI HUB — Motion controller
 * Motion library handles reveals and spring-based interactions.
 * Scroll effects use one passive listener and requestAnimationFrame.
 */

import {
  animate,
  inView
} from "https://esm.sh/motion@12.23.24";

const reduceMotion = window.matchMedia(
  "(prefers-reduced-motion: reduce)"
).matches;

const ease = [0.22, 1, 0.36, 1];

const spring = {
  type: "spring",
  stiffness: 280,
  damping: 26,
  mass: 0.8
};

const select = (selector, root = document) =>
  [...root.querySelectorAll(selector)];

document.documentElement.classList.add("motion-ready");

/* 1. Initial entry choreography: approximately 800ms */
function playEntry() {
  if (reduceMotion) return;

  const intro = document.querySelector(".auth-intro");
  const card = document.querySelector(".auth-card");

  if (intro) {
    const elements = [
      intro.querySelector(".eyebrow"),
      intro.querySelector("h1"),
      intro.querySelector("p"),
      ...select(".intro-points > div", intro)
    ].filter(Boolean);

    elements.forEach((element, index) => {
      animate(
        element,
        {
          opacity: [0, 1],
          y: [22, 0]
        },
        {
          duration: 0.65,
          delay: index * 0.11,
          ease
        }
      );
    });
  }

  if (card) {
    animate(
      card,
      {
        opacity: [0, 1],
        y: [24, 0],
        scale: [0.985, 1]
      },
      {
        duration: 0.75,
        delay: 0.38,
        ease
      }
    );
  }
}

/* 2. Viewport reveals, once only */
function setupReveals(root = document) {
  const targets = select(
    ".auth-card, .hero, .stat-card, .section-heading, " +
    ".tool-card, .admin-panel, .notice-panel, .motion-showcase",
    root
  );

  targets.forEach((element, index) => {
    if (element.dataset.motionObserved) return;
    element.dataset.motionObserved = "true";

    if (reduceMotion) {
      element.style.opacity = "1";
      element.style.transform = "none";
      return;
    }

    inView(
      element,
      () => {
        animate(
          element,
          {
            opacity: [0, 1],
            y: [20, 0]
          },
          {
            duration: 0.7,
            delay: Math.min(index % 5, 4) * 0.055,
            ease
          }
        );
      },
      {
        once: true,
        amount: "some"
      }
    );
  });
}

/* 3. Magnetic buttons and press feedback */
function setupMagneticButtons(root = document) {
  if (
    reduceMotion ||
    !window.matchMedia("(pointer: fine)").matches
  ) return;

  select(".btn, .icon-btn", root).forEach(button => {
    if (button.dataset.magneticReady) return;
    button.dataset.magneticReady = "true";

    button.addEventListener("pointermove", event => {
      const rect = button.getBoundingClientRect();
      const x = event.clientX - rect.left - rect.width / 2;
      const y = event.clientY - rect.top - rect.height / 2;

      animate(
        button,
        {
          x: x * 0.10,
          y: y * 0.10
        },
        spring
      );
    });

    button.addEventListener("pointerleave", () => {
      animate(button, { x: 0, y: 0 }, spring);
    });

    button.addEventListener("pointerdown", () => {
      animate(button, { scale: 0.97 }, {
        duration: 0.12,
        ease
      });
    });

    button.addEventListener("pointerup", () => {
      animate(button, { scale: 1 }, spring);
    });
  });
}

/* 4. Bento card pointer illumination */
function setupCardDepth(root = document) {
  select(".tool-card", root).forEach(card => {
    if (card.dataset.depthReady) return;
    card.dataset.depthReady = "true";

    card.addEventListener("pointermove", event => {
      const rect = card.getBoundingClientRect();

      card.style.setProperty(
        "--pointer-x",
        `${event.clientX - rect.left}px`
      );

      card.style.setProperty(
        "--pointer-y",
        `${event.clientY - rect.top}px`
      );
    });
  });
}

/* 5. Scroll progress and gentle parallax */
function setupScrollStory() {
  const progress = document.getElementById("scrollProgress");
  const heroVisual = document.querySelector(".hero-decoration");
  const showcase = document.querySelector(".showcase-visual");

  let frame = 0;

  function update() {
    const maxScroll =
      document.documentElement.scrollHeight - window.innerHeight;

    const amount = maxScroll > 0
      ? window.scrollY / maxScroll
      : 0;

    if (progress) {
      progress.style.transform = `scaleX(${amount})`;
    }

    if (!reduceMotion && heroVisual) {
      const rect = heroVisual.getBoundingClientRect();
      const offset = Math.max(-22, Math.min(22, rect.top * -0.035));

      heroVisual.style.setProperty(
        "--hero-parallax",
        `${offset}px`
      );
    }

    if (!reduceMotion && showcase) {
      const rect = showcase.getBoundingClientRect();
      const viewport = window.innerHeight;

      const depth = Math.max(
        0,
        Math.min(1, (viewport - rect.top) / (viewport + rect.height))
      );

      const y = (0.5 - depth) * 38;
      const rotation = (depth - 0.5) * 8;

      showcase.style.transform =
        `translate3d(0, ${y}px, 0) rotate(${rotation}deg)`;
    }

    frame = 0;
  }

  function requestUpdate() {
    if (!frame) {
      frame = requestAnimationFrame(update);
    }
  }

  window.addEventListener("scroll", requestUpdate, {
    passive: true
  });

  window.addEventListener("resize", requestUpdate, {
    passive: true
  });

  requestUpdate();

  /* Clean up if this page is ever embedded or navigated away from. */
  window.addEventListener("pagehide", () => {
    window.removeEventListener("scroll", requestUpdate);
    window.removeEventListener("resize", requestUpdate);
    if (frame) cancelAnimationFrame(frame);
  }, { once: true });
}

/* 6. Smooth View Transition helper */
function setupViewTransitions() {
  if (!document.startViewTransition || reduceMotion) return;

  document.addEventListener("click", event => {
    const link = event.target.closest("a[data-view-transition]");
    if (!link) return;

    const destination = link.getAttribute("href");

    if (!destination || destination.startsWith("#")) return;

    event.preventDefault();

    document.startViewTransition(() => {
      window.location.href = destination;
    });
  });
}

/* 7. Watch dynamically inserted dashboard cards */
const observer = new MutationObserver(records => {
  for (const record of records) {
    record.addedNodes.forEach(node => {
      if (!(node instanceof HTMLElement)) return;

      setupReveals(node);
      setupMagneticButtons(node);
      setupCardDepth(node);
    });
  }
});

observer.observe(document.body, {
  childList: true,
  subtree: true
});

/* Initialize */
playEntry();
setupReveals();
setupMagneticButtons();
setupCardDepth();
setupScrollStory();
setupViewTransitions();
