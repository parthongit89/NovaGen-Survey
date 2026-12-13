// NovaGen Survey Hub — Multi-step assessment & real-time XGBoost risk scoring

const MEDIANS = {
  BMI: 26,
  Blood_Pressure: 134,
  Cholesterol: 199,
  Glucose_Level: 100,
  Heart_Rate: 74,
  Stress_Level: 4,
};

let currentStep = 0;
let stressSkipped = false;

const consentCheckbox = document.getElementById("consent-checkbox");
const btnStart = document.getElementById("btn-start");
const progressText = document.getElementById("progress-text");
const stressSlider = document.getElementById("input-stress");
const stressBadge = document.getElementById("stress-badge");
const btnStressSkip = document.getElementById("btn-stress-skip");

consentCheckbox.addEventListener("change", () => {
  btnStart.disabled = !consentCheckbox.checked;
});

btnStart.addEventListener("click", () => goToStep(1));

document.querySelectorAll(".btn-next").forEach((btn) => {
  btn.addEventListener("click", () => {
    const next = Number(btn.dataset.next);
    if (next === 5) renderReviewCards();
    goToStep(next);
  });
});

document.querySelectorAll(".btn-prev").forEach((btn) => {
  btn.addEventListener("click", () => {
    goToStep(Number(btn.dataset.prev));
  });
});

// Unknown toggles on Step 2
document.querySelectorAll(".unknown-toggle").forEach((cb) => {
  cb.addEventListener("change", () => {
    const input = document.getElementById(cb.dataset.target);
    input.disabled = cb.checked;
    if (cb.checked) {
      input.dataset.prevVal = input.value;
      input.value = "";
      input.placeholder = "Not entered (uses cohort baseline)";
    } else {
      input.value = input.dataset.prevVal || "";
    }
  });
});

// Stress slider
stressSlider.addEventListener("input", () => {
  stressSkipped = false;
  stressBadge.textContent = `${stressSlider.value} / 10`;
});

btnStressSkip.addEventListener("click", () => {
  stressSkipped = true;
  stressBadge.textContent = "Prefer not to say";
});

function goToStep(step) {
  currentStep = step;
  document.querySelectorAll(".survey-step").forEach((el) => el.classList.add("hidden"));
  document.getElementById(`step-${step}`).classList.remove("hidden");
  updateProgressUI(step);
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function updateProgressUI(step) {
  const pctMap = { 0: 0, 1: 0, 2: 25, 3: 50, 4: 75, 5: 100, 6: 100 };
  const pct = pctMap[step] ?? 0;
  progressText.textContent = `${pct}% complete`;

  const filledSegments = pct / 25;
  for (let i = 1; i <= 4; i++) {
    const seg = document.getElementById(`seg-${i}`);
    seg.classList.toggle("bg-[#0F766E]", i <= filledSegments);
    seg.classList.toggle("bg-slate-200", i > filledSegments);
  }

  document.querySelectorAll("#sidebar-steps .step-item").forEach((li) => {
    const s = Number(li.dataset.step);
    const badge = li.querySelector(".step-badge");
    li.classList.remove("bg-[#EBF5F9]", "text-[#005A7A]", "font-semibold");
    badge.className = "step-badge w-6 h-6 rounded-md text-xs font-bold flex items-center justify-center";

    if (step === 6 || s < step) {
      badge.classList.add("bg-[#E6F4F1]", "text-[#0F766E]");
      badge.textContent = "✓";
    } else if (s === step) {
      li.classList.add("bg-[#EBF5F9]", "text-[#005A7A]", "font-semibold");
      badge.classList.add("bg-[#005A7A]", "text-white");
      badge.textContent = s === 5 ? "✓" : `0${s}`;
    } else {
      badge.classList.add("bg-slate-100", "text-slate-600");
      badge.textContent = s === 5 ? "✓" : `0${s}`;
    }
  });
}

function collectPayload() {
  const age = Number(document.getElementById("input-age").value || 34);
  const bmiRaw = document.getElementById("input-bmi").value;
  const bmi = bmiRaw ? Number(bmiRaw) : MEDIANS.BMI;

  const getVital = (inputId, unknownId, fallback) => {
    if (document.getElementById(unknownId).checked) return fallback;
    const val = document.getElementById(inputId).value;
    return val ? Number(val) : fallback;
  };

  const bloodGroup = document.getElementById("input-blood-group").value;
  const dietType = document.getElementById("input-diet-type").value;
  const smokingRaw = document.querySelector('input[name="smoking"]:checked')?.value || "0";
  const alcoholRaw = document.getElementById("input-alcohol").value;
  const mentalRaw = document.getElementById("input-mental-health").value;

  return {
    Age: age,
    BMI: bmi,
    Blood_Pressure: getVital("input-bp", "unknown-bp", MEDIANS.Blood_Pressure),
    Cholesterol: getVital("input-chol", "unknown-chol", MEDIANS.Cholesterol),
    Glucose_Level: getVital("input-glucose", "unknown-glucose", MEDIANS.Glucose_Level),
    Heart_Rate: getVital("input-hr", "unknown-hr", MEDIANS.Heart_Rate),
    Sleep_Hours: Number(document.getElementById("input-sleep").value || 7),
    Exercise_Hours: Number(document.getElementById("input-exercise").value || 2),
    Water_Intake: Number(document.getElementById("input-water").value || 3.5),
    Stress_Level: stressSkipped ? MEDIANS.Stress_Level : Number(stressSlider.value),
    Smoking: parseInt(smokingRaw, 10),
    Alcohol: parseInt(alcoholRaw, 10),
    Diet: parseInt(document.getElementById("input-diet").value, 10),
    MentalHealth: parseInt(mentalRaw, 10),
    PhysicalActivity: parseInt(document.getElementById("input-activity").value, 10),
    MedicalHistory: parseInt(document.getElementById("input-medical-history").value, 10),
    Allergies: parseInt(document.getElementById("input-allergies").value, 10),
    Diet_Type__Vegan: dietType === "vegan",
    Diet_Type__Vegetarian: dietType === "vegetarian",
    Blood_Group_AB: bloodGroup === "AB",
    Blood_Group_B: bloodGroup === "B",
    Blood_Group_O: bloodGroup === "O",
  };
}

function renderReviewCards() {
  const p = collectPayload();
  const bg = document.getElementById("input-blood-group");
  const bgText = bg.options[bg.selectedIndex].text;
  const bmiText = document.getElementById("input-bmi").value ? `${p.BMI} kg/m²` : "Not provided (baseline 26)";

  const vitalText = (unknownId, val, unit) =>
    document.getElementById(unknownId).checked ? "I don't know" : `${val} ${unit}`;

  const sections = [
    {
      title: "Basic information",
      step: 1,
      items: [
        ["Age", `${p.Age} years`],
        ["Blood group", bgText],
        ["BMI", bmiText],
      ],
    },
    {
      title: "Health measurements",
      step: 2,
      items: [
        ["Systolic blood pressure", vitalText("unknown-bp", p.Blood_Pressure, "mmHg")],
        ["Total cholesterol", vitalText("unknown-chol", p.Cholesterol, "mg/dL")],
        ["Blood glucose", vitalText("unknown-glucose", p.Glucose_Level, "mg/dL")],
        ["Resting heart rate", vitalText("unknown-hr", p.Heart_Rate, "bpm")],
      ],
    },
    {
      title: "Lifestyle assessment",
      step: 3,
      items: [
        ["Average sleep", `${p.Sleep_Hours} h / night`],
        ["Exercise", `${p.Exercise_Hours} h / week`],
        ["Daily water intake", `${p.Water_Intake} L / day`],
        ["Stress level", stressSkipped ? "Prefer not to say" : `${p.Stress_Level} / 10`],
      ],
    },
    {
      title: "Health background",
      step: 4,
      items: [
        ["Medical history", document.getElementById("input-medical-history").selectedOptions[0].text],
        ["Known allergies", document.getElementById("input-allergies").selectedOptions[0].text],
        ["Mental well-being", document.getElementById("input-mental-health").selectedOptions[0].text],
      ],
    },
  ];

  const container = document.getElementById("review-cards");
  container.innerHTML = sections
    .map(
      (sec) => `
      <div class="rounded-xl border border-slate-200 p-4 sm:p-5">
        <div class="flex items-center justify-between mb-3">
          <h3 class="font-semibold text-[#072A38] text-sm">${sec.title}</h3>
          <button type="button" onclick="goToStep(${sec.step})" class="px-3 py-1 rounded-md border border-slate-300 text-xs font-semibold text-[#005A7A] hover:bg-slate-50">Edit</button>
        </div>
        <div class="grid sm:grid-cols-2 gap-y-2 gap-x-6 text-xs">
          ${sec.items
            .map(
              ([k, v]) => `
            <div class="flex justify-between gap-2">
              <span class="text-slate-500">${k}</span>
              <span class="font-semibold text-[#072A38] text-right">${v}</span>
            </div>`
            )
            .join("")}
        </div>
      </div>`
    )
    .join("");
}

document.getElementById("btn-submit").addEventListener("click", async () => {
  const btn = document.getElementById("btn-submit");
  const errBox = document.getElementById("submit-error");
  errBox.classList.add("hidden");
  btn.disabled = true;
  btn.textContent = "Analyzing & saving...";

  try {
    const payload = collectPayload();
    const res = await fetch("/api/survey/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const detail = await res.json().catch(() => ({}));
      throw new Error(detail.detail ? JSON.stringify(detail.detail) : `Server error (${res.status})`);
    }

    const data = await res.json();
    renderResultCard(data);
    goToStep(6);
  } catch (err) {
    errBox.textContent = `Submission failed: ${err.message}`;
    errBox.classList.remove("hidden");
  } finally {
    btn.disabled = false;
    btn.textContent = "Submit assessment ✓";
  }
});

function renderResultCard(data) {
  const isHealthy = data.prediction === 0;
  document.getElementById("res-label").textContent = `${data.prediction_label} (${data.prediction})`;
  document.getElementById("res-prob").textContent = `${data.risk_percentage}%`;
  document.getElementById("res-eligibility").textContent = data.clinical_eligibility;
  document.getElementById("res-record-id").textContent = `#${data.id}`;

  const tierBadge = document.getElementById("res-tier-badge");
  tierBadge.textContent = data.risk_tier;
  tierBadge.className = "px-3 py-1 rounded-full text-xs font-bold ";

  const bar = document.getElementById("res-bar");
  bar.style.width = `${Math.max(4, data.risk_percentage)}%`;

  if (data.risk_tier === "Low Risk") {
    tierBadge.className += "bg-[#E6F4F1] text-[#0F766E]";
    bar.className = "h-full rounded-full bg-[#0D9488] transition-all duration-500";
  } else if (data.risk_tier === "Moderate Risk") {
    tierBadge.className += "bg-amber-100 text-amber-800";
    bar.className = "h-full rounded-full bg-amber-500 transition-all duration-500";
  } else {
    tierBadge.className += "bg-rose-100 text-rose-800";
    bar.className = "h-full rounded-full bg-rose-600 transition-all duration-500";
  }

  if (!isHealthy) {
    document.getElementById("res-label").classList.add("text-rose-700");
  } else {
    document.getElementById("res-label").classList.remove("text-rose-700");
  }
}

document.getElementById("btn-restart").addEventListener("click", () => {
  consentCheckbox.checked = false;
  btnStart.disabled = true;
  goToStep(0);
});
