/* ==========================================================================
   MultiClient Chart.js Analytics Renderer
   Theme-reactive, responsive, reusable charts with empty/loading/error states.
   Uses locally vendored Chart.js UMD build (js/vendor/chart.umd.min.js).
   ========================================================================== */
(function () {
  "use strict";

  const instances = new Map();
  let lastMounts = [];

  function cssVar(name, fallback) {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
  }

  function palette() {
    const isDark = document.documentElement.dataset.theme !== "light";
    return {
      isDark,
      red: cssVar("--red", "#E63946"),
      redFill: isDark ? "rgba(230, 57, 70, 0.16)" : "rgba(230, 57, 70, 0.12)",
      green: cssVar("--green", "#25C46A"),
      greenFill: isDark ? "rgba(37, 196, 106, 0.16)" : "rgba(24, 156, 82, 0.12)",
      amber: cssVar("--amber", "#F4BD4F"),
      blue: cssVar("--blue", "#60A5FA"),
      muted: isDark ? "#64748B" : "#94A3B8",
      grid: cssVar("--chart-grid", "rgba(148,163,184,0.14)"),
      tick: cssVar("--chart-tick", "#94A3B8"),
      tooltipBg: cssVar("--chart-tooltip-bg", "#0F172A"),
      tooltipBorder: cssVar("--chart-tooltip-border", "#334155"),
      tooltipText: cssVar("--chart-tooltip-text", "#F8FAFC"),
      surface: cssVar("--surface", "#1B2633")
    };
  }

  function formatINR(value) {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0
    }).format(Number(value) || 0);
  }

  function baseOptions(p, extras = {}) {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    return {
      responsive: true,
      maintainAspectRatio: false,
      animation: reduced ? false : { duration: 280, easing: "easeOutQuart" },
      plugins: {
        legend: {
          position: "top",
          align: "end",
          labels: {
            color: p.tick,
            usePointStyle: true,
            pointStyle: "circle",
            boxWidth: 8,
            boxHeight: 8,
            padding: 16,
            font: { family: "Manrope, sans-serif", size: 12, weight: "600" }
          }
        },
        tooltip: {
          backgroundColor: p.tooltipBg,
          titleColor: p.tooltipText,
          bodyColor: p.tooltipText,
          borderColor: p.tooltipBorder,
          borderWidth: 1,
          padding: 11,
          cornerRadius: 10,
          titleFont: { family: "Manrope, sans-serif", size: 12, weight: "700" },
          bodyFont: { family: "Manrope, sans-serif", size: 12, weight: "500" },
          displayColors: true
        }
      },
      ...extras
    };
  }

  function setCanvasState(wrap, state, message) {
    if (!wrap) return;
    let overlay = wrap.querySelector(".chart-state");
    if (!state) {
      if (overlay) overlay.remove();
      return;
    }
    if (!overlay) {
      overlay = document.createElement("div");
      overlay.className = "chart-state";
      wrap.appendChild(overlay);
    }
    if (state === "loading") {
      overlay.innerHTML = `<div class="skeleton" style="width:65%;height:14px"></div><div class="skeleton" style="width:42%;height:12px"></div><span>Loading chart data…</span>`;
    } else if (state === "empty") {
      const icon = window.Icons ? window.Icons.svg("bar-chart-3", { size: 22 }) : "";
      overlay.innerHTML = `${icon}<strong>No data available</strong><span>${message || "No records match this period yet."}</span>`;
    } else if (state === "error") {
      const icon = window.Icons ? window.Icons.svg("x", { size: 22 }) : "";
      overlay.innerHTML = `${icon}<strong>Chart unavailable</strong><span>${message || "Unable to render chart right now."}</span>`;
    }
  }

  function destroyChart(id) {
    if (instances.has(id)) {
      instances.get(id).destroy();
      instances.delete(id);
    }
  }

  function buildConfig(type, data, p) {
    const scaleFont = { family: "Manrope, sans-serif", size: 11, weight: "600" };

    if (type === "revenue") {
      return {
        type: "line",
        data: {
          labels: data.labels,
          datasets: [{
            label: "Sample revenue (₹)",
            data: data.revenue,
            borderColor: p.green,
            backgroundColor: p.greenFill,
            borderWidth: 2.5,
            fill: true,
            tension: 0.36,
            pointRadius: 3.5,
            pointHoverRadius: 6,
            pointBackgroundColor: p.green,
            pointBorderColor: p.surface,
            pointBorderWidth: 2
          }]
        },
        options: baseOptions(p, {
          interaction: { mode: "index", intersect: false },
          scales: {
            x: { grid: { display: false }, ticks: { color: p.tick, font: scaleFont }, border: { display: false } },
            y: {
              beginAtZero: true,
              grid: { color: p.grid },
              border: { display: false },
              ticks: {
                color: p.tick,
                font: scaleFont,
                callback: (v) => (v >= 1000 ? `₹${Math.round(v / 1000)}k` : `₹${v}`)
              }
            }
          },
          plugins: {
            ...baseOptions(p).plugins,
            tooltip: {
              ...baseOptions(p).plugins.tooltip,
              callbacks: { label: (ctx) => ` ${ctx.dataset.label}: ${formatINR(ctx.parsed.y)}` }
            }
          }
        })
      };
    }

    if (type === "bookings") {
      return {
        type: "bar",
        data: {
          labels: data.labels,
          datasets: [
            { label: "Confirmed", data: data.bookings.confirmed, backgroundColor: p.red, borderRadius: 5, maxBarThickness: 22 },
            { label: "Pending", data: data.bookings.pending, backgroundColor: p.amber, borderRadius: 5, maxBarThickness: 22 },
            { label: "Completed", data: data.bookings.completed, backgroundColor: p.green, borderRadius: 5, maxBarThickness: 22 }
          ]
        },
        options: baseOptions(p, {
          interaction: { mode: "index", intersect: false },
          scales: {
            x: { grid: { display: false }, ticks: { color: p.tick, font: scaleFont }, border: { display: false } },
            y: {
              beginAtZero: true,
              grid: { color: p.grid },
              border: { display: false },
              ticks: { color: p.tick, font: scaleFont, precision: 0 }
            }
          }
        })
      };
    }

    if (type === "status") {
      const s = data.statusTotals || { pending: 0, confirmed: 0, completed: 0, cancelled: 0 };
      return {
        type: "doughnut",
        data: {
          labels: ["Pending", "Confirmed", "Completed", "Cancelled"],
          datasets: [{
            data: [s.pending, s.confirmed, s.completed, s.cancelled],
            backgroundColor: [p.amber, p.red, p.green, p.muted],
            borderColor: p.surface,
            borderWidth: 3,
            hoverOffset: 6
          }]
        },
        options: baseOptions(p, {
          cutout: "66%",
          plugins: {
            ...baseOptions(p).plugins,
            legend: {
              position: "bottom",
              align: "center",
              labels: {
                color: p.tick,
                usePointStyle: true,
                pointStyle: "circle",
                boxWidth: 8,
                padding: 14,
                font: { family: "Manrope, sans-serif", size: 12, weight: "600" }
              }
            }
          }
        })
      };
    }

    if (type === "categories") {
      const cats = data.categories || [];
      return {
        type: "bar",
        data: {
          labels: cats.map((c) => c.label),
          datasets: [{
            label: "Bookings",
            data: cats.map((c) => c.count),
            backgroundColor: cats.map((_, i) => (i % 2 === 0 ? p.red : p.green)),
            borderRadius: 6,
            maxBarThickness: 22
          }]
        },
        options: baseOptions(p, {
          indexAxis: "y",
          plugins: { ...baseOptions(p).plugins, legend: { display: false } },
          scales: {
            x: { beginAtZero: true, grid: { color: p.grid }, border: { display: false }, ticks: { color: p.tick, font: scaleFont, precision: 0 } },
            y: { grid: { display: false }, border: { display: false }, ticks: { color: p.tick, font: scaleFont } }
          }
        })
      };
    }

    if (type === "popularity") {
      const items = data.servicePopularity || [];
      return {
        type: "bar",
        data: {
          labels: items.map((c) => c.label),
          datasets: [{
            label: "Bookings",
            data: items.map((c) => c.bookings),
            backgroundColor: p.green,
            borderRadius: 6,
            maxBarThickness: 28
          }]
        },
        options: baseOptions(p, {
          plugins: { ...baseOptions(p).plugins, legend: { display: false } },
          scales: {
            x: { grid: { display: false }, border: { display: false }, ticks: { color: p.tick, font: scaleFont } },
            y: { beginAtZero: true, grid: { color: p.grid }, border: { display: false }, ticks: { color: p.tick, font: scaleFont, precision: 0 } }
          }
        })
      };
    }

    if (type === "merchantPerformance") {
      return {
        type: "line",
        data: {
          labels: data.labels,
          datasets: [
            {
              label: "Revenue (₹)",
              data: data.revenue,
              borderColor: p.green,
              backgroundColor: p.greenFill,
              borderWidth: 2.5,
              tension: 0.35,
              fill: true,
              yAxisID: "y"
            },
            {
              label: "Completed bookings",
              data: data.bookings.completed,
              borderColor: p.red,
              backgroundColor: p.red,
              borderWidth: 2.2,
              tension: 0.35,
              fill: false,
              yAxisID: "y1"
            }
          ]
        },
        options: baseOptions(p, {
          interaction: { mode: "index", intersect: false },
          scales: {
            x: { grid: { display: false }, border: { display: false }, ticks: { color: p.tick, font: scaleFont } },
            y: {
              type: "linear",
              position: "left",
              beginAtZero: true,
              grid: { color: p.grid },
              border: { display: false },
              ticks: { color: p.tick, font: scaleFont, callback: (v) => (v >= 1000 ? `₹${Math.round(v / 1000)}k` : `₹${v}`) }
            },
            y1: {
              type: "linear",
              position: "right",
              beginAtZero: true,
              grid: { drawOnChartArea: false },
              border: { display: false },
              ticks: { color: p.tick, font: scaleFont, precision: 0 }
            }
          }
        })
      };
    }

    return null;
  }

  function renderChart(canvasId, type, dataset, options = {}) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return null;
    const wrap = canvas.closest(".chart-canvas-wrap");

    if (typeof window.Chart !== "function") {
      destroyChart(canvasId);
      setCanvasState(wrap, "error", "Local Chart.js library could not be loaded.");
      return null;
    }

    if (options.empty || (window.AnalyticsData && window.AnalyticsData.isEmpty(dataset))) {
      destroyChart(canvasId);
      setCanvasState(wrap, "empty", options.emptyMessage);
      return null;
    }

    setCanvasState(wrap, null);
    destroyChart(canvasId);

    const p = palette();
    const config = buildConfig(type, dataset, p);
    if (!config) {
      setCanvasState(wrap, "error", "Unknown chart type.");
      return null;
    }

    const instance = new window.Chart(canvas, config);
    instances.set(canvasId, instance);
    return instance;
  }

  function mountGroup(mounts, scope, period) {
    lastMounts = mounts.slice();
    const dataset = window.AnalyticsData ? window.AnalyticsData.getDataset(scope, period) : null;
    mounts.forEach((m) => {
      renderChart(m.id, m.type, dataset, { empty: m.empty, emptyMessage: m.emptyMessage });
    });
    // Store active context so theme toggles redraw seamlessly
    mountGroup._last = { scope, period };
  }

  function refreshTheme() {
    if (!lastMounts.length || !mountGroup._last) return;
    const { scope, period } = mountGroup._last;
    const dataset = window.AnalyticsData ? window.AnalyticsData.getDataset(scope, period) : null;
    lastMounts.forEach((m) => {
      renderChart(m.id, m.type, dataset, { empty: m.empty, emptyMessage: m.emptyMessage });
    });
  }

  document.addEventListener("multiclient:theme-change", refreshTheme);

  window.MultiCharts = {
    renderChart,
    mountGroup,
    destroyChart,
    refreshTheme,
    formatINR,
    setLoading(ids, isLoading) {
      ids.forEach((id) => {
        const wrap = document.getElementById(id)?.closest(".chart-canvas-wrap");
        setCanvasState(wrap, isLoading ? "loading" : null);
      });
    }
  };
})();
