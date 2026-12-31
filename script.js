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

// GA4: begin_checkout when a visitor clicks through to Whop.
// No value is sent because VIP and mentorship prices aren't published on this site.
const whopProducts = {
  "/profit-pros-day-trading": { item_id: "vip", item_name: "Profit Pros VIP" },
  "/beerpirate/beer-pirate-trades": { item_id: "mentorship", item_name: "1:1 mentorship" },
};
document.addEventListener("click", (e) => {
  const link = e.target.closest('a[href^="https://whop.com/"]');
  if (!link || typeof gtag !== "function") return;
  const item = whopProducts[link.pathname.replace(/\/$/, "")];
  gtag("event", "begin_checkout", { currency: "USD", items: item ? [item] : [] });
});
