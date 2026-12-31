/* ==========================================================================
   MultiClient Sample Analytics Data Layer
   NOTE: Clearly labelled demo datasets kept strictly separate from chart
   rendering logic so Express API + MongoDB endpoints can replace this later.
   ========================================================================== */
(function () {
  "use strict";

  const PERIOD_LABELS = {
    "7d": "Last 7 days",
    "30d": "Last 30 days",
    "90d": "Last 90 days",
    "12m": "Last 12 months"
  };

  // Demo merchant analytics datasets (sample figures only)
  const MERCHANT_DATA = {
    "7d": {
      labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
      revenue: [2400, 3100, 2850, 4200, 4800, 5600, 3900],
      bookings: {
        confirmed: [2, 3, 2, 4, 5, 6, 3],
        pending: [1, 1, 2, 1, 2, 1, 1],
        completed: [2, 2, 3, 3, 4, 5, 4]
      },
      statusTotals: { pending: 9, confirmed: 25, completed: 23, cancelled: 3 },
      categories: [
        { label: "Technology", count: 16 },
        { label: "Home Services", count: 14 },
        { label: "Beauty & Wellness", count: 11 },
        { label: "Repairs", count: 10 },
        { label: "Events", count: 6 },
        { label: "Education", count: 3 }
      ],
      servicePopularity: [
        { label: "Website Design", bookings: 12 },
        { label: "Home Cleaning", bookings: 10 },
        { label: "AC Repair", bookings: 9 },
        { label: "Salon & Grooming", bookings: 8 },
        { label: "Event Photos", bookings: 5 }
      ]
    },
    "30d": {
      labels: ["Wk 1", "Wk 2", "Wk 3", "Wk 4"],
      revenue: [18400, 22600, 20900, 27400],
      bookings: {
        confirmed: [14, 17, 15, 21],
        pending: [6, 5, 7, 4],
        completed: [12, 16, 18, 19]
      },
      statusTotals: { pending: 22, confirmed: 67, completed: 65, cancelled: 9 },
      categories: [
        { label: "Home Services", count: 44 },
        { label: "Technology", count: 39 },
        { label: "Repairs", count: 31 },
        { label: "Beauty & Wellness", count: 28 },
        { label: "Events", count: 12 },
        { label: "Education", count: 9 }
      ],
      servicePopularity: [
        { label: "Home Cleaning", bookings: 38 },
        { label: "Website Design", bookings: 31 },
        { label: "AC Repair", bookings: 27 },
        { label: "Salon & Grooming", bookings: 24 },
        { label: "Math Tutoring", bookings: 14 }
      ]
    },
    "90d": {
      labels: ["Month 1", "Month 2", "Month 3"],
      revenue: [76500, 89200, 96800],
      bookings: {
        confirmed: [54, 63, 71],
        pending: [16, 14, 12],
        completed: [49, 59, 68]
      },
      statusTotals: { pending: 42, confirmed: 188, completed: 176, cancelled: 24 },
      categories: [
        { label: "Home Services", count: 122 },
        { label: "Technology", count: 108 },
        { label: "Repairs", count: 84 },
        { label: "Beauty & Wellness", count: 72 },
        { label: "Education", count: 24 },
        { label: "Events", count: 20 }
      ],
      servicePopularity: [
        { label: "Home Cleaning", bookings: 104 },
        { label: "Website Design", bookings: 91 },
        { label: "AC Repair", bookings: 73 },
        { label: "Salon & Grooming", bookings: 65 },
        { label: "Event Photos", bookings: 31 }
      ]
    },
    "12m": {
      labels: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
      revenue: [52000, 58400, 61200, 65000, 71800, 68900, 74500, 81200, 79600, 86400, 92100, 96800],
      bookings: {
        confirmed: [38, 42, 46, 48, 52, 49, 55, 59, 57, 63, 68, 71],
        pending: [11, 9, 10, 12, 11, 8, 13, 12, 9, 11, 14, 12],
        completed: [34, 39, 43, 45, 50, 46, 51, 56, 54, 60, 64, 68]
      },
      statusTotals: { pending: 132, confirmed: 648, completed: 610, cancelled: 78 },
      categories: [
        { label: "Home Services", count: 382 },
        { label: "Technology", count: 344 },
        { label: "Repairs", count: 296 },
        { label: "Beauty & Wellness", count: 248 },
        { label: "Education", count: 112 },
        { label: "Events", count: 86 }
      ],
      servicePopularity: [
        { label: "Home Cleaning", bookings: 342 },
        { label: "Website Design", bookings: 298 },
        { label: "AC Repair", bookings: 264 },
        { label: "Salon & Grooming", bookings: 215 },
        { label: "Math Tutoring", bookings: 98 }
      ]
    }
  };

  // Demo platform-wide admin datasets (sample figures only)
  const ADMIN_DATA = {
    "7d": {
      labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
      revenue: [14200, 16800, 15900, 21400, 24600, 29300, 22100],
      bookings: {
        confirmed: [12, 15, 14, 19, 22, 27, 18],
        pending: [5, 4, 6, 5, 7, 6, 4],
        completed: [11, 13, 12, 17, 20, 24, 17]
      },
      statusTotals: { pending: 37, confirmed: 127, completed: 114, cancelled: 14 },
      categories: [
        { label: "Home Services", count: 74 },
        { label: "Technology", count: 62 },
        { label: "Repairs", count: 55 },
        { label: "Beauty & Wellness", count: 48 },
        { label: "Automotive", count: 26 },
        { label: "Education", count: 18 },
        { label: "Events", count: 9 }
      ],
      servicePopularity: [
        { label: "PixelCraft Studio", bookings: 54 },
        { label: "FreshNest Services", bookings: 48 },
        { label: "QuickFix Experts", bookings: 41 },
        { label: "GlowUp Studio", bookings: 36 },
        { label: "LearnWise Academy", bookings: 22 }
      ]
    },
    "30d": {
      labels: ["Wk 1", "Wk 2", "Wk 3", "Wk 4"],
      revenue: [86000, 99500, 108200, 124600],
      bookings: {
        confirmed: [68, 79, 86, 98],
        pending: [19, 17, 21, 15],
        completed: [62, 74, 81, 93]
      },
      statusTotals: { pending: 72, confirmed: 331, completed: 310, cancelled: 36 },
      categories: [
        { label: "Home Services", count: 196 },
        { label: "Technology", count: 168 },
        { label: "Repairs", count: 142 },
        { label: "Beauty & Wellness", count: 118 },
        { label: "Automotive", count: 58 },
        { label: "Education", count: 39 },
        { label: "Events", count: 28 }
      ],
      servicePopularity: [
        { label: "PixelCraft Studio", bookings: 162 },
        { label: "FreshNest Services", bookings: 148 },
        { label: "QuickFix Experts", bookings: 121 },
        { label: "GlowUp Studio", bookings: 109 },
        { label: "DriveCare Garage", bookings: 64 }
      ]
    },
    "90d": {
      labels: ["Month 1", "Month 2", "Month 3"],
      revenue: [318000, 369000, 418300],
      bookings: {
        confirmed: [252, 294, 331],
        pending: [54, 49, 44],
        completed: [236, 279, 310]
      },
      statusTotals: { pending: 147, confirmed: 877, completed: 825, cancelled: 92 },
      categories: [
        { label: "Home Services", count: 512 },
        { label: "Technology", count: 448 },
        { label: "Repairs", count: 376 },
        { label: "Beauty & Wellness", count: 304 },
        { label: "Automotive", count: 142 },
        { label: "Education", count: 96 },
        { label: "Events", count: 63 }
      ],
      servicePopularity: [
        { label: "PixelCraft Studio", bookings: 428 },
        { label: "FreshNest Services", bookings: 392 },
        { label: "QuickFix Experts", bookings: 318 },
        { label: "GlowUp Studio", bookings: 274 },
        { label: "DriveCare Garage", bookings: 158 }
      ]
    },
    "12m": {
      labels: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
      revenue: [215000, 232000, 248000, 261000, 284000, 276000, 298000, 319000, 312000, 344000, 378000, 418300],
      bookings: {
        confirmed: [172, 184, 198, 210, 224, 219, 236, 252, 248, 274, 302, 331],
        pending: [38, 35, 39, 41, 37, 34, 42, 40, 36, 44, 46, 44],
        completed: [160, 173, 186, 196, 211, 206, 222, 239, 233, 260, 286, 310]
      },
      statusTotals: { pending: 476, confirmed: 2850, completed: 2682, cancelled: 294 },
      categories: [
        { label: "Home Services", count: 1640 },
        { label: "Technology", count: 1412 },
        { label: "Repairs", count: 1186 },
        { label: "Beauty & Wellness", count: 942 },
        { label: "Automotive", count: 488 },
        { label: "Education", count: 356 },
        { label: "Events", count: 278 }
      ],
      servicePopularity: [
        { label: "PixelCraft Studio", bookings: 1380 },
        { label: "FreshNest Services", bookings: 1246 },
        { label: "QuickFix Experts", bookings: 1024 },
        { label: "GlowUp Studio", bookings: 896 },
        { label: "DriveCare Garage", bookings: 528 }
      ]
    }
  };

  /**
   * Future API seam:
   * Replace this synchronous lookup with `fetch('/api/analytics?scope=...&period=...')`
   */
  function getDataset(scope = "merchant", period = "30d") {
    const source = scope === "admin" ? ADMIN_DATA : MERCHANT_DATA;
    const data = source[period] || source["30d"];
    return JSON.parse(JSON.stringify(data));
  }

  function getPeriodLabel(period) {
    return PERIOD_LABELS[period] || PERIOD_LABELS["30d"];
  }

  function isEmpty(dataset) {
    if (!dataset || !dataset.labels || !dataset.labels.length) return true;
    const revSum = (dataset.revenue || []).reduce((a, b) => a + b, 0);
    const statusSum = Object.values(dataset.statusTotals || {}).reduce((a, b) => a + b, 0);
    return revSum === 0 && statusSum === 0;
  }

  window.AnalyticsData = {
    isSampleData: true,
    PERIOD_LABELS,
    getDataset,
    getPeriodLabel,
    isEmpty
  };
})();
