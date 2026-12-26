// Light, Dark or System. This preference is the ONLY thing LeakLens ever saves.
(function () {
  const KEY = "leaklens-theme", root = document.documentElement, system = matchMedia("(prefers-color-scheme: dark)");
  let choice = "system";
  try { choice = localStorage.getItem(KEY) || "system"; } catch { /* storage blocked: use System */ }
  const apply = () => {
    root.dataset.theme = choice === "system" ? (system.matches ? "dark" : "light") : choice;
    document.querySelectorAll("[data-theme-choice]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.themeChoice === choice)));
  };
  apply();
  system.addEventListener("change", apply);
  document.addEventListener("DOMContentLoaded", () => {
    apply();
    document.querySelectorAll("[data-theme-choice]").forEach((button) => (button.onclick = () => {
      choice = button.dataset.themeChoice;
      try { localStorage.setItem(KEY, choice); } catch { /* preference lasts for this visit only */ }
      root.classList.add("theming");
      apply();
      setTimeout(() => root.classList.remove("theming"), 350);
    }));
  });
})();
