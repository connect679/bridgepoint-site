/* Subtle scroll reveal for the WAVU™ Season page. Content stays visible without JavaScript
   and for visitors who prefer reduced motion. */
document.addEventListener("DOMContentLoaded", () => {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reducedMotion || !("IntersectionObserver" in window)) return;
  const sections = document.querySelectorAll(".bp-reveal");
  if (!sections.length) return;
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) { entry.target.classList.add("is-visible"); observer.unobserve(entry.target); }
    });
  }, { threshold: 0.1, rootMargin: "0px 0px -20px 0px" });
  sections.forEach((section) => observer.observe(section));
  document.documentElement.classList.add("bp-motion-enabled");
});
