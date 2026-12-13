// NovaGen Survey Hub — Research Dashboard & History View

const filterTier = document.getElementById("filter-tier");
const btnRefresh = document.getElementById("btn-refresh");

async function loadDashboard() {
  const tier = filterTier.value;
  const params = new URLSearchParams({ limit: "100" });
  if (tier) params.set("risk_tier", tier);

  const tbody = document.getElementById("records-tbody");
  try {
    const res = await fetch(`/api/survey/records?${params.toString()}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();

    renderStats(data.stats);
    renderTable(data.records);
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="8" class="py-8 text-center text-rose-600">Failed to load records: ${err.message}</td></tr>`;
  }
}

function renderStats(stats) {
  document.getElementById("kpi-total").textContent = stats.total_submissions;
  document.getElementById("kpi-healthy").textContent = `${stats.healthy_count} (${stats.healthy_rate}%)`;
  document.getElementById("kpi-unhealthy").textContent = stats.unhealthy_count;
  document.getElementById("kpi-avg-risk").textContent = `${(stats.avg_risk_probability * 100).toFixed(1)}%`;

  const low = stats.tier_breakdown["Low Risk"] || 0;
  const mod = stats.tier_breakdown["Moderate Risk"] || 0;
  const high = stats.tier_breakdown["High Risk"] || 0;
  const total = Math.max(1, low + mod + high);

  document.getElementById("tier-low").textContent = low;
  document.getElementById("tier-mod").textContent = mod;
  document.getElementById("tier-high").textContent = high;

  document.getElementById("bar-low").style.width = `${(low / total) * 100}%`;
  document.getElementById("bar-mod").style.width = `${(mod / total) * 100}%`;
  document.getElementById("bar-high").style.width = `${(high / total) * 100}%`;
}

function tierBadgeClass(tier) {
  if (tier === "Low Risk") return "bg-[#E6F4F1] text-[#0F766E]";
  if (tier === "Moderate Risk") return "bg-amber-100 text-amber-800";
  return "bg-rose-100 text-rose-800";
}

function renderTable(records) {
  const tbody = document.getElementById("records-tbody");
  document.getElementById("record-count").textContent = `${records.length} record(s) shown`;

  if (!records.length) {
    tbody.innerHTML = `<tr><td colspan="8" class="py-10 text-center text-slate-400">No survey submissions found yet.</td></tr>`;
    return;
  }

  tbody.innerHTML = records
    .map((r) => {
      const dt = new Date(r.created_at).toLocaleString();
      const probPct = (r.risk_probability * 100).toFixed(1);
      const predClass = r.prediction === 0 ? "text-[#0F766E] font-semibold" : "text-rose-700 font-semibold";
      return `
      <tr class="hover:bg-slate-50/80 transition-colors">
        <td class="py-3 px-4 font-mono text-xs text-slate-500">#${r.id}</td>
        <td class="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">${dt}</td>
        <td class="py-3 px-4 text-xs">${r.Age}y / ${r.BMI}</td>
        <td class="py-3 px-4 text-xs text-slate-600">${r.Blood_Pressure} / ${r.Cholesterol} / ${r.Glucose_Level} / ${r.Heart_Rate}</td>
        <td class="py-3 px-4 text-xs text-slate-600">${r.Sleep_Hours}h / ${r.Exercise_Hours}h</td>
        <td class="py-3 px-4 text-xs ${predClass}">${r.prediction_label} (${r.prediction})</td>
        <td class="py-3 px-4 font-semibold text-xs text-[#072A38]">${probPct}%</td>
        <td class="py-3 px-4">
          <span class="px-2.5 py-1 rounded-full text-[11px] font-bold ${tierBadgeClass(r.risk_tier)}">${r.risk_tier}</span>
        </td>
      </tr>`;
    })
    .join("");
}

filterTier.addEventListener("change", loadDashboard);
btnRefresh.addEventListener("click", loadDashboard);
loadDashboard();
