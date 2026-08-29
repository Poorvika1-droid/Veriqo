import type { Merchant, VeriqoState } from "./types";

const now = () => new Date().toISOString();

/**
 * Primary demo merchant — Lumen & Loom
 * Seeded with deliberate trust blockers:
 *   1. GSTIN missing on merchant origin
 *   2. Catalog price ≠ live PDP price (drift of ₹400)
 *   3. Claimed stock (18) overstates live inventory (4)
 *   4. Returns policy unpublished / empty body
 */
export function demoMerchant(): Merchant {
  return {
    id:    "mch_lumen_loom",
    name:  "Lumen & Loom",
    legalName: "Lumen Loom Atelier Pvt Ltd",
    domain:    "store.veriqo.local",
    tagline:   "Handwoven linens for rooms that keep their promises.",
    city:      "Jaipur",
    gstin:     null,                  // BLOCKER: missing GSTIN
    razorpayAccountLabel: "Lumen Loom Razorpay",
    trustScore: 41,
    blockers: [
      "GSTIN missing on merchant identity",
      "Catalog price does not match live PDP",
      "Claimed stock overstates live inventory",
      "Returns policy unpublished",
    ],
    products: [
      {
        sku:              "LL-THRW-04",
        slug:             "indigo-dabu-throw",
        name:             "Indigo Dabu Throw",
        description:
          "Vegetable-dyed cotton throw, 150 × 200 cm. Block-printed in Sanganer. Machine-wash cold.",
        claimedPricePaise: 489900,    // BLOCKER: catalog says ₹4,899
        livePricePaise:    529900,    //          live PDP says ₹5,299 — drift
        claimedStock:      18,        // BLOCKER: catalog claims 18
        liveStock:         4,         //          live inventory is 4
        currency:          "INR",
        category:          "Home textiles",
        imageHint:         "indigo",
      },
      {
        sku:              "LL-NAP-12",
        slug:             "raw-silk-napkins",
        name:             "Raw Silk Napkin Set",
        description:      "Set of four undyed raw silk napkins with hand-rolled hems.",
        claimedPricePaise: 249900,
        livePricePaise:    249900,    // price matches — no drift
        claimedStock:      40,
        liveStock:         40,        // stock matches
        currency:          "INR",
        category:          "Table",
        imageHint:         "silk",
      },
    ],
    policies: [
      {
        slug:      "shipping",
        title:     "Shipping",
        published: true,
        updatedAt: now(),
        body:      "Dispatch in 2–4 working days from Jaipur. India-wide courier. Tracking issued at fulfillment.",
      },
      {
        slug:      "returns",
        title:     "Returns & cancellations",
        published: false,             // BLOCKER: unpublished
        updatedAt: now(),
        body:      "",                // BLOCKER: empty body
      },
      {
        slug:      "privacy",
        title:     "Privacy",
        published: true,
        updatedAt: now(),
        body:      "Order and payment identifiers are retained for audit. Card data is never stored on Veriqo or the merchant origin.",
      },
    ],
  };
}

/**
 * Secondary merchant — Aranya Craft Co.
 * In staging: policies complete, GSTIN published, but price and stock are in sync.
 * Represents a merchant that passes initial trust checks without needing optimizer repair.
 */
export function stagingMerchant(): Merchant {
  return {
    id:    "mch_aranya_craft",
    name:  "Aranya Craft Co.",
    legalName: "Aranya Handicrafts LLP",
    domain:    "aranya.veriqo.local",
    tagline:   "Earth-fired ceramics from the Deccan plateau.",
    city:      "Pune",
    gstin:     "27AABCA5531Q1ZK",
    razorpayAccountLabel: "Aranya Craft Razorpay",
    trustScore: 88,
    blockers:   [],
    products: [
      {
        sku:              "AC-BOWL-02",
        slug:             "terracotta-serving-bowl",
        name:             "Terracotta Serving Bowl",
        description:      "Hand-thrown, kiln-fired terracotta serving bowl, 28 cm diameter. Food-safe glaze. Dishwasher safe.",
        claimedPricePaise: 179900,
        livePricePaise:    179900,
        claimedStock:      12,
        liveStock:         12,
        currency:          "INR",
        category:          "Tableware",
        imageHint:         "terracotta",
      },
      {
        sku:              "AC-MUG-08",
        slug:             "ash-glaze-mug",
        name:             "Ash Glaze Mug",
        description:      "Wood-ash glazed stoneware mug, 320 ml. Each piece unique. Microwave safe.",
        claimedPricePaise: 89900,
        livePricePaise:    89900,
        claimedStock:      30,
        liveStock:         30,
        currency:          "INR",
        category:          "Tableware",
        imageHint:         "ceramic",
      },
    ],
    policies: [
      {
        slug:      "shipping",
        title:     "Shipping",
        published: true,
        updatedAt: now(),
        body:      "Ships within 3 working days from Pune. Pan-India delivery via BlueDart. Fragile packing included.",
      },
      {
        slug:      "returns",
        title:     "Returns & cancellations",
        published: true,
        updatedAt: now(),
        body:      "Returns accepted within 10 days of delivery for items damaged in transit. Unboxing video required for damage claims. Cancellations accepted before dispatch. Refunds via original Razorpay payment method within 5–7 working days.",
      },
      {
        slug:      "privacy",
        title:     "Privacy",
        published: true,
        updatedAt: now(),
        body:      "Order data retained for audit compliance. No card data stored on our servers. All payments processed by Razorpay.",
      },
    ],
  };
}

export function seedState(): VeriqoState {
  return {
    merchants: [demoMerchant(), stagingMerchant()],
    runs:      [],
    orders:    [],
    audit:     [],
  };
}
