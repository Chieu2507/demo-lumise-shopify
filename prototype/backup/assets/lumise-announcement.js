(() => {
  const root = document.querySelector("[data-announcement-carousel]");
  if (!root) return;

  const slides = Array.from(root.querySelectorAll("[data-announcement-slide]"));
  const prevBtn = root.querySelector("[data-announcement-prev]");
  const nextBtn = root.querySelector("[data-announcement-next]");
  if (slides.length <= 1) return;

  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let currentIndex = 0;
  let requestedIndex = 0;
  let requestedDirection = 1;
  let moving = false;

  for (const [index, slide] of slides.entries()) slide.inert = index !== currentIndex;

  function showRequestedSlide() {
    if (moving || requestedIndex === currentIndex) return;

    const outgoing = slides[currentIndex];
    const incoming = slides[requestedIndex];
    currentIndex = requestedIndex;
    outgoing.inert = true;
    incoming.inert = false;
    outgoing.classList.remove("is-active");
    incoming.classList.add("is-active");
    if (motion.matches) return;

    moving = true;
    outgoing.dataset.motion = "leave";
    incoming.dataset.motion = "enter";
    root.dataset.direction = requestedDirection < 0 ? "previous" : "next";

    function finish(event) {
      if (event.animationName !== "lm-announcement-enter") return;

      incoming.removeEventListener("animationend", finish);
      incoming.removeEventListener("animationcancel", finish);
      delete outgoing.dataset.motion;
      delete incoming.dataset.motion;
      moving = false;
      showRequestedSlide();
    }

    incoming.addEventListener("animationend", finish);
    incoming.addEventListener("animationcancel", finish);
  }

  function move(direction) {
    requestedDirection = direction;
    requestedIndex = (requestedIndex + direction + slides.length) % slides.length;
    showRequestedSlide();
  }

  nextBtn.addEventListener("click", () => move(1));
  prevBtn.addEventListener("click", () => move(-1));
})();

(() => {
  document.querySelectorAll("[data-localization]").forEach((item) => {
    const label = item.querySelector("[data-localization-label]");
    const trigger = item.querySelector(".localization-trigger");
    const menu = item.querySelector(".localization-popover");
    const name = menu.getAttribute("aria-label");
    const options = Array.from(menu.querySelectorAll(".localization-option"));
    trigger.setAttribute("aria-label", name + ", " + label.textContent);

    item.addEventListener("pointerenter", event => {
      if (event.pointerType === "mouse" && matchMedia("(hover: hover) and (pointer: fine)").matches) item.open = true;
    });
    item.addEventListener("pointerleave", event => {
      if (event.pointerType === "mouse" && !menu.contains(document.activeElement)) item.open = false;
    });
    item.addEventListener("focusout", event => {
      if (!item.contains(event.relatedTarget)) item.open = false;
    });
    item.addEventListener("keydown", event => {
      if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      item.open = true;
      const index = options.indexOf(document.activeElement);
      const last = options.length - 1;
      if (event.key === "Home") options[0].focus();
      else if (event.key === "End") options[last].focus();
      else if (event.key === "ArrowDown") options[(index + 1) % options.length].focus();
      else options[index <= 0 ? last : index - 1].focus();
    });

    options.forEach((option) => {
      option.addEventListener("click", () => {
        const value = option.dataset.value || option.textContent.trim();
        label.textContent = value;
        trigger.setAttribute("aria-label", name + ", " + value);
        item.open = false;
        trigger.focus({ preventScroll: true });

        options.forEach((opt) => {
          const selected = opt === option;
          opt.classList.toggle("is-selected", selected);
          opt.setAttribute("aria-checked", String(selected));
        });
      });
    });
  });
})();

const header = document.querySelector('.lm-storefront-header');
const utility = document.querySelector('.announcement-bar');
const search = header.querySelector('.lm-storefront-search');
const searchInput = search.querySelector('input');
const searchItems = [...search.querySelectorAll('li')];
const emptySearch = search.querySelector('[role="status"]');

function filterDemos() {
  const query = searchInput.value.trim().toLocaleLowerCase();
  for (const item of searchItems) {
    const link = item.querySelector('a');
    const terms = `${link.textContent} ${link.dataset.vi} ${link.getAttribute('href')}`.toLocaleLowerCase();
    item.hidden = !terms.includes(query);
  }
  emptySearch.hidden = searchItems.some(item => !item.hidden);
}

search.addEventListener('toggle', () => {
  if (search.open) searchInput.focus();
});
searchInput.addEventListener('input', filterDemos);

new IntersectionObserver(([entry]) => {
  header.toggleAttribute('data-stuck', !entry.isIntersecting && entry.boundingClientRect.bottom <= 0);
}).observe(utility);
