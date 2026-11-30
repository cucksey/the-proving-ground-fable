(() => {
  const menuToggle = document.getElementById("menuToggle");
  const primaryNav = document.getElementById("primaryNav");

  function setMenuOpen(open) {
    menuToggle.setAttribute("aria-expanded", String(open));
    primaryNav.classList.toggle("is-open", open);
  }

  menuToggle.addEventListener("click", () => {
    setMenuOpen(menuToggle.getAttribute("aria-expanded") === "false");
  });
  primaryNav.addEventListener("click", (event) => {
    if (event.target.closest("a")) setMenuOpen(false);
  });
  document.getElementById("siteHeader").addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menuToggle.getAttribute("aria-expanded") === "true") {
      setMenuOpen(false);
      menuToggle.focus();
    }
  });

  const tabList = document.querySelector('[role="tablist"]');
  const tabs = Array.from(tabList.querySelectorAll('[role="tab"]'));
  const panels = tabs.map((tab) => document.getElementById(tab.getAttribute("aria-controls")));

  function selectTab(index) {
    tabs.forEach((tab, position) => {
      const selected = position === index;
      tab.tabIndex = selected ? 0 : -1;
      tab.setAttribute("aria-selected", String(selected));
      panels[position].hidden = !selected;
    });
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener("focus", () => selectTab(index));
    tab.addEventListener("click", () => selectTab(index));
    tab.addEventListener("keydown", (event) => {
      const destinations = {
        ArrowLeft: (index + tabs.length - 1) % tabs.length,
        ArrowRight: (index + 1) % tabs.length,
        Home: 0,
        End: tabs.length - 1
      };
      if (!Object.hasOwn(destinations, event.key)) return;
      event.preventDefault();
      tabs[destinations[event.key]].focus();
    });
  });

  const enquiry = document.getElementById("enquiryModal");
  const approval = document.getElementById("businessCaseModal");
  const dialogTitle = document.getElementById("modalTitle");
  const dialogIntro = document.getElementById("modalSub");
  const interestLabel = document.getElementById("dynamicFieldLabel");
  const interestInput = document.getElementById("interestInput");
  const form = document.getElementById("enquiryForm");
  const status = document.getElementById("draftStatus");
  const draftPanel = document.getElementById("draftPanel");
  const draftPreview = document.getElementById("draftPreview");
  const modeButtons = document.querySelectorAll(".switch-btn");
  const letterStatus = document.getElementById("letterStatus");
  const letter = approval.querySelector(".letter");
  const openApproval = document.getElementById("openBusinessCase");

  const modes = {
    partner: {
      title: "Request partner prospectus",
      intro: "The 2027 prospectus will be available as partner allocations are finalised. You can prepare an email request here.",
      label: "Partner category",
      email: "partners@theprovingground.au",
      subject: "The Proving Ground | 2027 partner prospectus request"
    },
    delegate: {
      title: "Register fleet buyer interest",
      intro: "Express interest in the proposed programme. Registration opens once dates and venue are confirmed.",
      label: "Approximate fleet size and mix",
      email: "delegates@theprovingground.au",
      subject: "The Proving Ground | 2027 fleet buyer interest"
    },
    media: {
      title: "Speaking and press enquiries",
      intro: "Suggest an education session or enquire about media access to the proposed summit.",
      label: "Publication or proposed session",
      email: "partners@theprovingground.au",
      subject: "The Proving Ground | 2027 speaker or media enquiry"
    }
  };

  let activeMode = "partner";
  let returnFocus = null;

  function setMode(mode) {
    activeMode = mode;
    const details = modes[mode];
    dialogTitle.textContent = details.title;
    dialogIntro.textContent = details.intro;
    interestLabel.textContent = details.label + " (optional)";
    interestInput.value = "";
    status.textContent = "";
    draftPreview.value = "";
    draftPanel.hidden = true;
    modeButtons.forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.mode === mode));
    });
  }

  function showDialog(dialog, opener) {
    const fromDrawer = primaryNav.contains(opener);
    returnFocus = fromDrawer ? menuToggle : opener;
    if (fromDrawer) setMenuOpen(false);
    dialog.showModal();
  }

  document.querySelectorAll("[data-open-modal]").forEach((button) => {
    button.addEventListener("click", () => {
      form.reset();
      setMode(button.dataset.openModal);
      showDialog(enquiry, button);
    });
  });
  openApproval.addEventListener("click", () => {
    letterStatus.textContent = "";
    showDialog(approval, openApproval);
  });

  [enquiry, approval].forEach((dialog) => {
    dialog.querySelector("[data-close-dialog]").addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener("close", () => {
      if (returnFocus && returnFocus.getClientRects().length) {
        returnFocus.focus();
      }
    });
  });

  modeButtons.forEach((button) => {
    button.addEventListener("click", () => setMode(button.dataset.mode));
  });

  function buildDraft() {
    const details = modes[activeMode];
    const fields = new FormData(form);
    const body = [
      `Name: ${fields.get("name")}`,
      `Role: ${fields.get("role")}`,
      `Organisation: ${fields.get("org")}`,
      `Work email: ${fields.get("email")}`,
      `${details.label}: ${fields.get("interest") || "Not specified"}`,
      `Notes: ${fields.get("notes") || "None"}`
    ].join("\n");
    return { details, body, text: `To: ${details.email}\nSubject: ${details.subject}\n\n${body}` };
  }

  function showDraft(text) {
    draftPreview.value = text;
    draftPanel.hidden = false;
  }

  form.addEventListener("input", () => {
    if (!draftPanel.hidden) showDraft(buildDraft().text);
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const { details, body, text } = buildDraft();
    showDraft(text);
    status.textContent = "Email draft requested. If your email app does not open, use the draft below.";
    draftPreview.focus();
    window.location.href = `mailto:${details.email}?subject=${encodeURIComponent(details.subject)}&body=${encodeURIComponent(body)}`;
  });

  document.getElementById("copyDraft").addEventListener("click", async () => {
    if (!form.reportValidity()) return;
    const { text } = buildDraft();
    showDraft(text);
    try {
      await navigator.clipboard.writeText(text);
      status.textContent = "Draft copied. Paste it into your email app when you’re ready.";
    } catch {
      draftPreview.focus();
      draftPreview.select();
      status.textContent = "Clipboard unavailable. The draft is selected for manual copy.";
    }
  });

  document.getElementById("copyLetter").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(letter.innerText);
      letterStatus.textContent = "Letter copied.";
    } catch {
      letterStatus.textContent = "Clipboard unavailable. Select the letter text or download a copy.";
    }
  });

  document.getElementById("printLetterBtn").addEventListener("click", () => {
    document.body.classList.add("printing-approval");
    window.addEventListener("afterprint", () => {
      document.body.classList.remove("printing-approval");
    }, { once: true });
    window.print();
  });
})();
