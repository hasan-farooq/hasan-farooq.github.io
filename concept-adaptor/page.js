const descriptions = {
  all: document.querySelector("#explanation").textContent,
  finding: "The amber outline marks the opacity. The question calls it an abnormality without saying what it is.",
  anatomy: "The teal outline traces the patient’s right lung. The R marker shows why it appears on the left of the image.",
  location: "The striped area marks the upper part of the lung. This adds a more precise location to the answer."
};

const views = document.querySelectorAll("[data-view]");
views.forEach(button => {
  button.addEventListener("click", () => {
    const view = button.dataset.view;
    views.forEach(item => item.setAttribute("aria-pressed", String(item === button)));
    document.querySelectorAll("[data-layer], [data-word]").forEach(item => {
      const concept = item.dataset.layer || item.dataset.word;
      item.classList.toggle("inactive", view !== "all" && view !== concept);
    });
    document.querySelector("#explanation").textContent = descriptions[view];
  });
});

const copy = document.querySelector("#copy");
copy.addEventListener("click", async () => {
  const bib = document.querySelector("#bib");
  try {
    await navigator.clipboard.writeText(bib.textContent);
    copy.textContent = "Copied";
  } catch {
    window.getSelection().selectAllChildren(bib);
    copy.textContent = "Selected for manual copy";
  }
  setTimeout(() => { copy.textContent = "Copy BibTeX"; }, 2500);
});
