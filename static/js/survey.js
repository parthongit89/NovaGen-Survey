// NovaGen Survey Hub — Validated Multi-step Survey, Height/Weight -> BMI, & Results Summary

const MEDIANS = {
  BMI: 26,
  Blood_Pressure: 134,
  Cholesterol: 199,
  Glucose_Level: 100,
  Heart_Rate: 74,
  Stress_Level: 4,
};

let stressSkipped = false;

const consentCheckbox = document.getElementById("consent-checkbox");
const btnStart = document.getElementById("btn-start");
const stressSlider = document.getElementById("input-stress");
const stressBadge = document.getElementById("stress-badge");
const btnStressSkip = document.getElementById("btn-stress-skip");
const heightInput = document.getElementById("input-height");
const weightInput = document.getElementById("input-weight");
const infoPopover = document.getElementById("info-popover");
const infoPopoverText = document.getElementById("info-popover-text");

consentCheckbox.addEventListener("change", () => {
  btnStart.disabled = !consentCheckbox.checked;
});

btnStart.addEventListener("click", () => goToStep(1));

// Info ("i") button popover
document.querySelectorAll(".info-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    infoPopoverText.textContent = btn.dataset.info;
    infoPopover.classList.remove("hidden");
  });
});
document.getElementById("info-popover-close").addEventListener("click", () => {
  infoPopover.classList.add("hidden");
});

// Field validation helper
function validateInput(input) {
  if (input.disabled) {
    clearFieldError(input);
    return true;
  }
  const raw = input.value.trim();
  const isOptional = input.dataset.optional === "true";
  if (!raw) {
    if (isOptional) {
      clearFieldError(input);
      return true;
    }
    showFieldError(input, `${input.dataset.label} is required.`);
    return false;
  }
  const val = Number(raw);
  const min = Number(input.dataset.min);
  const max = Number(input.dataset.max);
  const unit = input.dataset.unit || "";
  if (Number.isNaN(val) || val < min || val > max) {
    showFieldError(input, `${input.dataset.label} must be between ${min} and ${max} ${unit}.`);
    return false;
  }
  clearFieldError(input);
  return true;
}

function showFieldError(input, msg) {
  input.classList.add("border-rose-500", "focus:border-rose-500", "focus:ring-rose-200");
  const errEl = input.closest("div").parentElement.querySelector(".field-error");
  if (errEl) {
    errEl.textContent = msg;
    errEl.classList.remove("hidden");
  }
}

function clearFieldError(input) {
  input.classList.remove("border-rose-500", "focus:border-rose-500", "focus:ring-rose-200");
  const errEl = input.closest("div").parentElement.querySelector(".field-error");
  if (errEl) {
    errEl.textContent = "";
    errEl.classList.add("hidden");
  }
}

function validateStep(stepNum) {
  const stepEl = document.getElementById(`step-${stepNum}`);
  const inputs = stepEl.querySelectorAll(".validated-input");
  let allValid = true;
  inputs.forEach((inp) => {
    if (!validateInput(inp)) allValid = false;
  });
  return allValid;
}

document.querySelectorAll(".validated-input").forEach((inp) => {
  inp.addEventListener("input", () => validateInput(inp));
  inp.addEventListener("blur", () => validateInput(inp));
});

// Height & Weight -> Live BMI preview
function computeBMI() {
  const h = Number(heightInput.value);
  const w = Number(weightInput.value);
  if (h >= 100 && h <= 250 && w >= 25 && w <= 250) {
    const bmi = w / ((h / 100) ** 2);
    return Math.min(70, Math.max(10, Number(bmi.toFixed(1))));
  }
  return null;
}

function updateBMIPreview() {
  const preview = document.getElementById("bmi-preview");
  const valEl = document.getElementById("bmi-preview-val");
  const bmi = computeBMI();
  if (bmi !== null) {
    valEl.textContent = `${bmi} kg/m²`;
    preview.classList.remove("hidden");
    preview.classList.add("flex");
  } else {
    preview.classList.add("hidden");
    preview.classList.remove("flex");
  }
}

heightInput.addEventListener("input", updateBMIPreview);
weightInput.addEventListener("input", updateBMIPreview);

// Step navigation
document.querySelectorAll(".btn-next").forEach((btn) => {
  btn.addEventListener("click", () => {
    const currentStep = Number(btn.closest(".survey-step").id.replace("step-", ""));
    if (!validateStep(currentStep)) return;
    goToStep(Number(btn.dataset.next));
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
      input.placeholder = "Not entered";
      clearFieldError(input);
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
  document.querySelectorAll(".survey-step").forEach((el) => el.classList.add("hidden"));
  if (step === 5) {
    document.getElementById("survey-card").classList.add("hidden");
    document.getElementById("step-5").classList.remove("hidden");
  } else {
    document.getElementById("survey-card").classList.remove("hidden");
    document.getElementById(`step-${step}`).classList.remove("hidden");
  }
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function collectPayload() {
  const age = Number(document.getElementById("input-age").value || 34);
  const bmi = computeBMI() ?? MEDIANS.BMI;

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
    Water_Intake: Number(document.getElementById("input-water").value || 2.5),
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

document.getElementById("btn-submit").addEventListener("click", async () => {
  const btn = document.getElementById("btn-submit");
  const errBox = document.getElementById("submit-error");
  errBox.classList.add("hidden");
  btn.disabled = true;
  btn.textContent = "Submitting...";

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
    renderThankYouResults(data, payload);
    goToStep(5);
  } catch (err) {
    errBox.textContent = `Submission failed: ${err.message}`;
    errBox.classList.remove("hidden");
  } finally {
    btn.disabled = false;
    btn.textContent = "Submit";
  }
});

function renderThankYouResults(data, payload) {
  // Health Index = (1 - risk_probability) * 100
  const healthIndex = Math.round((1 - data.risk_probability) * 100);
  document.getElementById("res-health-score").textContent = `${healthIndex}%`;
  document.getElementById("res-record-badge").textContent = `Record #${data.id}`;
  document.getElementById("res-pred-badge").textContent = `${data.prediction_label} (${data.prediction})`;

  // Gauge dot along semicircle: angle from 180deg (0%) to 0deg (100%)
  const angleRad = Math.PI * (1 - healthIndex / 100);
  const cx = 110 + 86 * Math.cos(angleRad);
  const cy = 110 - 86 * Math.sin(angleRad);
  const dot = document.getElementById("gauge-dot");
  dot.setAttribute("cx", cx.toFixed(1));
  dot.setAttribute("cy", cy.toFixed(1));

  const profileEl = document.getElementById("res-profile-label");
  const summaryEl = document.getElementById("res-summary-text");
  if (data.risk_tier === "Low Risk") {
    profileEl.textContent = "Balanced Profile";
    profileEl.className = "text-xs font-bold text-[#0F766E] mt-0.5";
    summaryEl.textContent = `Based on your survey inputs, your key indicators fall within a healthy, balanced range (risk score: ${data.risk_percentage}%).`;
  } else if (data.risk_tier === "Moderate Risk") {
    profileEl.textContent = "Moderate Profile";
    profileEl.className = "text-xs font-bold text-amber-700 mt-0.5";
    summaryEl.textContent = `Your profile shows a moderate risk score (${data.risk_percentage}%). Adjusting lifestyle factors like sleep or activity can help improve balance.`;
  } else {
    profileEl.textContent = "Attention Needed";
    profileEl.className = "text-xs font-bold text-rose-700 mt-0.5";
    summaryEl.textContent = `Your indicators suggest elevated health risk (${data.risk_percentage}%). Consider reviewing your clinical measurements with a healthcare professional.`;
  }

  const certainty = Math.max(data.risk_probability, 1 - data.risk_probability);
  document.getElementById("res-confidence").textContent = certainty >= 0.8 ? "Strong Match" : "Moderate Match";

  // Top 3 Key Factors visual range bars
  const bmi = payload.BMI;
  const bmiPos = Math.min(92, Math.max(8, ((bmi - 15) / 20) * 100));
  const bmiStatus =
    bmi >= 18.5 && bmi <= 24.9
      ? { label: "Optimal", cls: "bg-[#E6F4F1] text-[#0F766E]" }
      : bmi < 18.5 || (bmi >= 25 && bmi <= 29.9)
      ? { label: "Moderate", cls: "bg-amber-100 text-amber-800" }
      : { label: "Elevated", cls: "bg-rose-100 text-rose-800" };

  const sleep = payload.Sleep_Hours;
  const sleepPos = Math.min(92, Math.max(8, (sleep / 11) * 100));
  const sleepStatus =
    sleep >= 7 && sleep <= 9
      ? { label: "Good", cls: "bg-[#E6F4F1] text-[#0F766E]" }
      : sleep >= 5.5
      ? { label: "Moderate", cls: "bg-amber-100 text-amber-800" }
      : { label: "Low", cls: "bg-rose-100 text-rose-800" };

  const act = payload.PhysicalActivity;
  const actPos = act === 2 ? 80 : act === 1 ? 48 : 22;
  const actStatus =
    act === 2
      ? { label: "Optimal", cls: "bg-[#E6F4F1] text-[#0F766E]" }
      : act === 1
      ? { label: "Balanced", cls: "bg-[#E6F4F1] text-[#0F766E]" }
      : { label: "Slightly Low", cls: "bg-amber-100 text-amber-800" };

  const factors = [
    {
      name: "BMI",
      pos: bmiPos,
      status: bmiStatus,
      bar: `<div class="h-2 rounded-full bg-[#F5CD79] w-[28%]"></div><div class="h-2 rounded-full bg-[#7ED0B6] w-[42%]"></div><div class="h-2 rounded-full bg-[#F0A59B] w-[30%]"></div>`,
    },
    {
      name: "Sleep Hours",
      pos: sleepPos,
      status: sleepStatus,
      bar: `<div class="h-2 rounded-full bg-[#F0A59B] w-[30%]"></div><div class="h-2 rounded-full bg-[#7ED0B6] w-[45%]"></div><div class="h-2 rounded-full bg-[#F5CD79] w-[25%]"></div>`,
    },
    {
      name: "Activity Level",
      pos: actPos,
      status: actStatus,
      bar: `<div class="h-2 rounded-full bg-[#F0A59B] w-[25%]"></div><div class="h-2 rounded-full bg-[#F5CD79] w-[28%]"></div><div class="h-2 rounded-full bg-[#7ED0B6] w-[47%]"></div>`,
    },
  ];

  document.getElementById("key-factors-list").innerHTML = factors
    .map(
      (f) => `
      <div class="grid grid-cols-1 sm:grid-cols-12 items-center gap-3">
        <span class="sm:col-span-3 text-sm font-semibold text-[#072A38]">${f.name}</span>
        <div class="sm:col-span-7 relative flex items-center gap-1">
          ${f.bar}
          <span class="absolute w-3.5 h-3.5 rounded-full bg-[#072A38] border-2 border-white shadow -translate-x-1/2" style="left: ${f.pos}%"></span>
        </div>
        <div class="sm:col-span-2 sm:text-right">
          <span class="inline-block px-3 py-1 rounded-full text-xs font-semibold ${f.status.cls}">${f.status.label}</span>
        </div>
      </div>`
    )
    .join("");

  document.getElementById("range-written-summary").innerHTML = `
    <strong>Submitted Ranges Summary:</strong>
    BMI <strong>${payload.BMI} kg/m²</strong> (optimal: 18.5–24.9),
    Sleep <strong>${payload.Sleep_Hours} h/night</strong> (recommended: 7–9 h),
    Exercise <strong>${payload.Exercise_Hours} h/week</strong>,
    Systolic BP <strong>${payload.Blood_Pressure} mmHg</strong>,
    and Blood Glucose <strong>${payload.Glucose_Level} mg/dL</strong>.
  `;
}

document.getElementById("btn-restart").addEventListener("click", () => {
  consentCheckbox.checked = false;
  btnStart.disabled = true;
  goToStep(0);
});
