// Mobile nav
const toggle = document.querySelector(".nav__toggle");
const links = document.getElementById("nav-links");
toggle.addEventListener("click", () => {
  const open = links.classList.toggle("is-open");
  toggle.setAttribute("aria-expanded", String(open));
});
links.addEventListener("click", (e) => {
  if (e.target.tagName === "A") {
    links.classList.remove("is-open");
    toggle.setAttribute("aria-expanded", "false");
  }
});

// Hero clip: nothing downloads until the visitor presses play
const heroVideo = document.querySelector(".phone video");
const playBtn = document.querySelector(".phone__play");
if (heroVideo && playBtn) {
  playBtn.addEventListener("click", () => {
    playBtn.hidden = true;
    heroVideo.controls = true;
    heroVideo.play();
    heroVideo.focus();
  });
}

// Only one clip plays at a time
const videos = document.querySelectorAll("video");
videos.forEach((v) => {
  v.addEventListener("play", () => {
    videos.forEach((other) => { if (other !== v) other.pause(); });
  });
});

document.getElementById("year").textContent = new Date().getFullYear();

// Member stories: show all
const storiesToggle = document.getElementById("stories-toggle");
if (storiesToggle) {
  const stories = document.querySelector(".stories");
  const label = storiesToggle.textContent;
  storiesToggle.addEventListener("click", () => {
    const open = stories.classList.toggle("is-expanded");
    storiesToggle.setAttribute("aria-expanded", String(open));
    storiesToggle.textContent = open ? "Show fewer" : label;
    if (!open) document.getElementById("members").scrollIntoView();
  });
}

// Live schedule: show session times in the visitor's local time zone
(function localizeSchedule() {
  const PT = "America/Los_Angeles";
  const localTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const now = new Date();
  const ptParts = Object.fromEntries(new Intl.DateTimeFormat("en-US", {
    timeZone: PT, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
  }).formatToParts(now).map((p) => [p.type, p.value]));
  const ptOffset = Date.UTC(ptParts.year, ptParts.month - 1, ptParts.day, ptParts.hour, ptParts.minute) - Math.floor(now.getTime() / 60000) * 60000;
  // The moment a Pacific wall-clock time happens today
  const fromPT = (hhmm) => {
    const [h, m] = hhmm.split(":").map(Number);
    return new Date(Date.UTC(ptParts.year, ptParts.month - 1, ptParts.day, h, m) - ptOffset);
  };
  const sameAsPT = new Intl.DateTimeFormat("en-US", { timeZone: localTz, hour: "numeric", minute: "2-digit" }).format(now)
    === new Intl.DateTimeFormat("en-US", { timeZone: PT, hour: "numeric", minute: "2-digit" }).format(now);
  if (sameAsPT) return;
  const time = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });
  const zone = new Intl.DateTimeFormat(undefined, { timeZoneName: "short" }).formatToParts(now).find((p) => p.type === "timeZoneName").value;
  document.querySelectorAll(".session__time[data-start]").forEach((el) => {
    const start = time.format(fromPT(el.dataset.start));
    const end = el.dataset.end ? " – " + time.format(fromPT(el.dataset.end)) : "";
    const local = el.nextElementSibling;
    local.textContent = `Your time: ${start}${end} ${zone}`;
    local.hidden = false;
  });
  const note = document.querySelector(".tz-note");
  if (note) { note.textContent = "Your local times are shown under each session."; note.hidden = false; }
})();

// GA4 conversion events. Never send names, emails, phone numbers, or form values.
(function trackGa4Conversions() {
  const checkoutProducts = {
    "whop.com/profit-pros-day-trading": {
      item_id: "profit_pros_vip",
      item_name: "Profit Pros VIP",
      price: 45,
    },
    "whop.com/beerpirate/beer-pirate-trades": {
      item_id: "mentorship",
      item_name: "1:1 mentorship",
      price: 100,
    },
  };

  function sendEvent(name, params, onDone) {
    if (typeof gtag !== "function") {
      if (onDone) onDone();
      return;
    }
    let finished = false;
    const done = () => {
      if (finished) return;
      finished = true;
      if (onDone) onDone();
    };
    gtag("event", name, Object.assign({}, params, {
      transport_type: "beacon",
      event_callback: done,
      event_timeout: 1500,
    }));
    if (onDone) setTimeout(done, 1600);
  }

  function hostPath(url) {
    return (url.hostname.replace(/^www\./, "") + url.pathname).replace(/\/+$/, "");
  }

  function isDiscordInvite(url) {
    const host = url.hostname.replace(/^www\./, "");
    if (host === "discord.gg") return true;
    return (host === "discord.com" || host === "discordapp.com") && url.pathname.indexOf("/invite/") === 0;
  }

  function isCheckoutLink(url) {
    const host = url.hostname.replace(/^www\./, "");
    return host === "whop.com" || host.endsWith(".whop.com")
      || host === "checkout.stripe.com" || host === "buy.stripe.com"
      || host === "paypal.com" || host.endsWith(".paypal.com");
  }

  function checkoutParams(url) {
    const product = checkoutProducts[hostPath(url)];
    const params = { currency: "USD", items: [] };
    if (product) {
      params.item_name = product.item_name;
      params.value = product.price;
      params.items = [{
        item_id: product.item_id,
        item_name: product.item_name,
        price: product.price,
        quantity: 1,
      }];
    } else {
      params.item_name = "Checkout";
    }
    return params;
  }

  function formKind(form) {
    const haystack = [
      form.id,
      form.getAttribute("name"),
      form.getAttribute("action"),
      form.getAttribute("data-ga-event"),
      form.className,
    ].join(" ").toLowerCase();
    if (form.matches("[data-ga-event='generate_lead']") || /\bcontact\b/.test(haystack)) return "generate_lead";
    if (form.matches("[data-ga-event='sign_up']") || /newsletter|waitlist|sign[\s_-]?up/.test(haystack)) return "sign_up";
    return null;
  }

  function handleLinkEvent(e) {
    if (e.defaultPrevented) return;
    if (e.type === "auxclick" && e.button !== 1) return;
    const link = e.target.closest && e.target.closest("a[href]");
    if (!link) return;

    const rawHref = link.getAttribute("href") || "";
    if (/^tel:/i.test(rawHref)) {
      sendEvent("phone_click", {});
      return;
    }

    let url;
    try {
      url = new URL(link.href, window.location.href);
    } catch (err) {
      return;
    }

    let eventName = null;
    let params = {};
    if (isDiscordInvite(url)) {
      eventName = "sign_up";
      params = { method: "discord" };
    } else if (isCheckoutLink(url)) {
      eventName = "begin_checkout";
      params = checkoutParams(url);
    }
    if (!eventName) return;

    const opensElsewhere = link.target === "_blank" || e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1;
    if (opensElsewhere) {
      sendEvent(eventName, params);
      return;
    }

    e.preventDefault();
    sendEvent(eventName, params, () => {
      window.location.href = link.href;
    });
  }

  document.addEventListener("click", handleLinkEvent, true);
  document.addEventListener("auxclick", handleLinkEvent, true);

  document.addEventListener("submit", (e) => {
    const form = e.target;
    if (!(form instanceof HTMLFormElement) || e.defaultPrevented) return;
    const kind = formKind(form);
    if (!kind) return;
    sendEvent(kind, { method: kind === "generate_lead" ? "contact_form" : "form" });
  }, true);
})();
