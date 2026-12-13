(() => {
  "use strict";

  if (location.protocol === "http:" || location.protocol === "https:") {
    const transition = document.createElement("style");
    transition.textContent = "@view-transition { navigation: auto; }";
    document.head.append(transition);
  }

  const menu = document.querySelector("#navigation");
  const menuButton = document.querySelector(".mobile-nav-button");
  function setMenu(open) {
    menu.classList.toggle("open", open);
    menuButton.setAttribute("aria-expanded", String(open));
    menuButton.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
  }
  menuButton.addEventListener("click", () => setMenu(!menu.classList.contains("open")));
  menu.addEventListener("click", event => {
    if (event.target.closest("a")) setMenu(false);
  });
  document.addEventListener("click", event => {
    if (!event.target.closest(".topbar")) setMenu(false);
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && menu.classList.contains("open")) {
      setMenu(false);
      menuButton.focus();
    }
  });
  matchMedia("(min-width: 701px)").addEventListener("change", () => setMenu(false));

  const tabList = document.querySelector(".vision-tabs");
  if (tabList) {
    const tabs = [...tabList.querySelectorAll("button")];
    tabList.setAttribute("role", "tablist");
    function selectTab(active) {
      tabs.forEach(tab => {
        const selected = tab === active;
        tab.setAttribute("aria-selected", String(selected));
        tab.tabIndex = selected ? 0 : -1;
        document.getElementById(tab.dataset.panel).hidden = !selected;
      });
    }
    tabs.forEach((tab, index) => {
      const panel = document.getElementById(tab.dataset.panel);
      tab.setAttribute("role", "tab");
      tab.setAttribute("aria-controls", panel.id);
      panel.setAttribute("role", "tabpanel");
      panel.setAttribute("aria-labelledby", tab.id);
      panel.tabIndex = 0;
      tab.addEventListener("click", () => selectTab(tab));
      tab.addEventListener("keydown", event => {
        let next;
        if (event.key === "ArrowLeft") next = (index - 1 + tabs.length) % tabs.length;
        if (event.key === "ArrowRight") next = (index + 1) % tabs.length;
        if (event.key === "Home") next = 0;
        if (event.key === "End") next = tabs.length - 1;
        if (next === undefined) return;
        event.preventDefault();
        selectTab(tabs[next]);
        tabs[next].focus();
      });
    });
    selectTab(tabs[0]);
  }

  const application = document.querySelector("#application");
  if (application) {
    const fileInput = document.querySelector("#candidate-cv");
    const nameInput = document.querySelector("#candidate-name");
    const fileLabel = document.querySelector("#file-label");
    const result = document.querySelector(".form-response");
    function checkName() {
      nameInput.setCustomValidity(nameInput.value && !nameInput.value.trim() ? "Enter your name." : "");
    }
    nameInput.addEventListener("input", checkName);
    fileInput.addEventListener("change", () => {
      const file = fileInput.files[0];
      fileLabel.textContent = file ? file.name : "Choose a file";
      let error = "";
      if (file && !/\.(pdf|docx?)$/i.test(file.name)) error = "Choose a PDF, DOC or DOCX file.";
      else if (file && file.size > 10 * 1024 * 1024) error = "Choose a file smaller than or equal to 10 MB.";
      fileInput.setCustomValidity(error);
      if (error) fileInput.reportValidity();
    });
    application.addEventListener("input", () => { result.textContent = ""; });
    // TEMPLATE: with no form endpoint set (data-template="true"), nothing is sent.
    // With an endpoint, the browser posts the form (multipart) to it.
    const template = application.dataset.template === "true";
    application.addEventListener("submit", event => {
      checkName();
      if (!application.reportValidity()) { event.preventDefault(); return; }
      if (template) {
        event.preventDefault();
        result.textContent = "Online applications are not open yet. " + fileInput.files[0].name + " was not sent.";
        return;
      }
      result.textContent = "Sending application…";
    });


    application.closest("dialog").addEventListener("close", () => {
      application.reset();
      fileInput.setCustomValidity("");
      nameInput.setCustomValidity("");
      result.textContent = "";
      fileLabel.textContent = "Choose a file";
    });
  }

  const preference = matchMedia("(prefers-reduced-motion: reduce)");
  function applyMotion() {
    document.documentElement.dataset.motion = preference.matches ? "paused" : "playing";
    window.dispatchEvent(new Event("motionchange"));
  }
  preference.addEventListener("change", applyMotion);
  window.addEventListener("pageshow", applyMotion);
  applyMotion();

  document.querySelectorAll("[data-open]").forEach(trigger => {
    trigger.addEventListener("click", () => {
      const dialog = document.getElementById(trigger.dataset.open);
      dialog.showModal();
    });
  });
  document.querySelectorAll("dialog").forEach(dialog => {
    dialog.querySelector("[data-close]").addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", event => {
      if (event.target !== dialog) return;
      const bounds = dialog.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right ||
          event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
    });
  });
})();
