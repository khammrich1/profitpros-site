// GA4 conversion events: checkout-link intent, not payment completion.
// Never pass visitor-supplied text, link URLs, phone numbers or form fields.
// Values are public advertised USD prices as of Dec 31, 2026 (subscription: first month);
// update if Whop prices change. These are checkout estimates, not purchase revenue.
(() => {
  "use strict";
  const products = {
    "/beerpirate/beerpirates-trading-bot": {
      "item_id": "beerpirate_sd_bot",
      "item_name": "BeerPirate Trades SD Bot",
      "price": 250
    },
    "/beerpirate/beer-pirate-trades": {
      "item_id": "beerpirate_mentorship",
      "item_name": "BeerPirate Trades Mentorship",
      "price": 100
    },
    "/profit-pros-day-trading": {
      "item_id": "profit_pros_vip",
      "item_name": "Profit Pros VIP",
      "price": 45
    },
    "/profit-pros-day-trading/profit-pros-day-trading": {
      "item_id": "profit_pros_vip",
      "item_name": "Profit Pros VIP",
      "price": 45
    }
  };

  function trackLink(event) {
    if (event.type === "auxclick" && event.button !== 1) return;
    const target = event.target;
    const link = target instanceof Element ? target.closest("a[href]") : null;
    if (!link || typeof window.gtag !== "function") return;

    const href = link.getAttribute("href");
    if (href && /^tel:/i.test(href)) {
      window.gtag("event", "phone_click");
      return;
    }

    let destination;
    try {
      destination = new URL(link.href, window.location.href);
    } catch {
      return;
    }
    if (destination.protocol !== "https:" || destination.hostname !== "whop.com") return;
    const path = destination.pathname.replace(/\/+$/, "");
    if (!Object.prototype.hasOwnProperty.call(products, path)) return;
    const item = products[path];

    const parameters = {
      currency: "USD",
      items: [{ item_id: item.item_id, item_name: item.item_name, quantity: 1 }]
    };
    if (typeof item.price === "number") {
      parameters.value = item.price;
      parameters.items[0].price = item.price;
    }

    // gtag handles outbound event transport. Never prevent or delay navigation.
    window.gtag("event", "begin_checkout", parameters);
  }

  document.addEventListener("click", trackLink, true);
  document.addEventListener("auxclick", trackLink, true);
})();
