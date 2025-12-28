// Rule-based health recommendations based on basic and deep info
// Inputs: basic (object), deep (object)
// Output: { diet: string[], activity: string[], medSafety: string[], tests: Array<{title:string, frequency:string, suggestedDueISO:string}> }

const addMonths = (date, months) => {
  const d = new Date(date);
  d.setMonth(d.getMonth() + months);
  return d.toISOString();
};

export function generateRecommendations(basic = {}, deep = {}) {
  const age = Number(basic.age || 0);
  const conditions = new Set(basic.conditions || []);
  const allergies = (basic.allergies || "").toLowerCase();
  const bloodGroup = (basic.bloodGroup || "").toUpperCase();
  const otherMeds = basic.otherMedications || {};
  const otherList = basic.otherMedsList || [];
  const meds = deep.medications || [];

  const diet = [];
  const activity = [];
  const medSafety = [];
  const general = [];
  const tests = [];

  // Generic safe recs
  diet.push("Prefer whole foods: vegetables, fruits, legumes, whole grains; limit ultra-processed items and trans fats.");
  activity.push("Aim for 150 minutes/week of moderate activity (e.g., brisk walking), plus 2x/week strength training.");

  // Age-based
  if (age >= 45) {
    tests.push({ title: "Annual lipid profile", frequency: "every 12 months", suggestedDueISO: addMonths(new Date(), 12) });
    tests.push({ title: "Annual blood pressure review", frequency: "every 12 months", suggestedDueISO: addMonths(new Date(), 12) });
  }
  if (age >= 50) {
    tests.push({ title: "Colon cancer screening (as advised)", frequency: "per guidelines", suggestedDueISO: addMonths(new Date(), 12) });
  }
  if (age >= 60) {
    tests.push({ title: "Bone density (DEXA)", frequency: "every 24 months", suggestedDueISO: addMonths(new Date(), 24) });
    diet.push("Ensure adequate protein and calcium; consider Vitamin D if deficient (per doctor).");
    activity.push("Add balance training (e.g., Tai Chi) to reduce fall risk.");
  }

  // Conditions-based
  if (conditions.has("Diabetes")) {
    diet.push("Distribute carbs across meals; prefer low-glycemic index foods; monitor sugar-sweetened beverages.");
    activity.push("At least 150 min/week; add light activity after meals (10–15 min walks).");
    tests.push({ title: "HbA1c", frequency: "every 3 months", suggestedDueISO: addMonths(new Date(), 3) });
    tests.push({ title: "Annual eye (retina) exam", frequency: "every 12 months", suggestedDueISO: addMonths(new Date(), 12) });
    tests.push({ title: "Kidney function (UACR/eGFR)", frequency: "every 12 months", suggestedDueISO: addMonths(new Date(), 12) });
  }
  if (conditions.has("BP")) {
    diet.push("Limit sodium (<2g/day); follow DASH-style diet; watch packaged foods.");
    activity.push("Aerobic activity 5 days/week; add stress-reduction (breathing, meditation).");
    tests.push({ title: "Home BP monitoring", frequency: "weekly", suggestedDueISO: addMonths(new Date(), 1) });
  }
  // Combined risk: Diabetes + BP
  if (conditions.has("Diabetes") && conditions.has("BP")) {
    diet.push("Blend DASH with low‑glycemic plan; limit sodium and refined carbs together.");
    tests.push({ title: "Kidney health (UACR/eGFR)", frequency: "every 6–12 months", suggestedDueISO: addMonths(new Date(), 6) });
    medSafety.push("When sick, monitor sugars and blood pressure more frequently; review sick‑day rules with your clinician.");
  }
  if (conditions.has("Cardiac Issues")) {
    diet.push("Mediterranean pattern: olive oil, nuts, fish; avoid trans fats.");
    activity.push("Follow cardiologist’s plan; start with supervised cardiac rehab if indicated.");
    tests.push({ title: "Lipid profile", frequency: "every 6–12 months", suggestedDueISO: addMonths(new Date(), 6) });
  }
  if (conditions.has("Asthma")) {
    activity.push("Regular activity as tolerated; warm-up to reduce exercise-induced symptoms; carry rescue inhaler.");
    medSafety.push("Review inhaler technique; track triggers; annual influenza vaccine recommended.");
  }
  if (conditions.has("Cancer")) {
    medSafety.push("Follow oncology team plan strictly; review drug interactions for chemotherapy or targeted agents.");
  }
  if (conditions.has("Thyroid")) {
    diet.push("Take medication on an empty stomach daily; avoid soy-based foods which can interfere with thyroid medication absorption.");
    activity.push("Exercise regularly to support metabolism and maintain consistent sleep patterns.");
    medSafety.push("Monitor TSH levels quarterly as advised by your doctor; stay consistent with medication timing.");
    tests.push({ title: "TSH (Thyroid function)", frequency: "every 3 months", suggestedDueISO: addMonths(new Date(), 3) });
  }
  if (conditions.has("Kidney")) {
    diet.push("Reduce salt and protein intake; drink adequate water unless restricted by your doctor.");
    activity.push("Maintain regular physical activity as tolerated; consult with your doctor about exercise levels.");
    medSafety.push("Monitor blood pressure and creatinine levels regularly; avoid NSAIDs (like ibuprofen) which can harm kidneys.");
    tests.push({ title: "Kidney function (Creatinine, eGFR)", frequency: "every 3-6 months", suggestedDueISO: addMonths(new Date(), 3) });
  }
  if (conditions.has("Arthritis")) {
    diet.push("Eat anti-inflammatory foods: turmeric, omega-3 rich fish, nuts; maintain healthy weight to reduce joint stress.");
    activity.push("Gentle morning stretches; avoid high-impact activities; swimming and water exercises are excellent for joints.");
    medSafety.push("Use warm compress for pain relief; consider physical therapy; avoid overuse of NSAIDs.");
    general.push("Arthritis management: balance activity with rest; maintain healthy weight; stay consistent with medications.");
  }

  // Check for specific conditions in "Other" medications list
  const otherText = (otherList || []).map(s=>String(s).toLowerCase()).join(' ');
  
  if (!conditions.has("Cancer") && otherText.includes('cancer')) {
    medSafety.push("Follow oncology team plan strictly; review drug interactions for chemotherapy or targeted agents.");
    general.push("Cancer treatment: maintain consistent follow-ups with your oncology team; report any new symptoms promptly.");
    tests.push({ title: "Oncology follow-up", frequency: "per oncologist", suggestedDueISO: addMonths(new Date(), 3) });
  }
  
  if (!conditions.has("Thyroid") && otherText.includes('thyroid')) {
    diet.push("Take medication on an empty stomach daily; avoid soy-based foods which can interfere with thyroid medication absorption.");
    activity.push("Exercise regularly to support metabolism and maintain consistent sleep patterns.");
    medSafety.push("Monitor TSH levels quarterly as advised by your doctor; stay consistent with medication timing.");
    tests.push({ title: "TSH (Thyroid function)", frequency: "every 3 months", suggestedDueISO: addMonths(new Date(), 3) });
  }

  if (!conditions.has("Kidney") && otherText.includes('kidney')) {
    diet.push("Reduce salt and protein intake; drink adequate water unless restricted by your doctor.");
    activity.push("Maintain regular physical activity as tolerated; consult with your doctor about exercise levels.");
    medSafety.push("Monitor blood pressure and creatinine levels regularly; avoid NSAIDs (like ibuprofen) which can harm kidneys.");
    tests.push({ title: "Kidney function (Creatinine, eGFR)", frequency: "every 3-6 months", suggestedDueISO: addMonths(new Date(), 3) });
  }

  if (!conditions.has("Arthritis") && otherText.includes('arthritis')) {
    diet.push("Eat anti-inflammatory foods: turmeric, omega-3 rich fish, nuts; maintain healthy weight to reduce joint stress.");
    activity.push("Gentle morning stretches; avoid high-impact activities; swimming and water exercises are excellent for joints.");
    medSafety.push("Use warm compress for pain relief; consider physical therapy; avoid overuse of NSAIDs.");
    general.push("Arthritis management: balance activity with rest; maintain healthy weight; stay consistent with medications.");
  }

  // Allergies -> safety
  if (allergies || otherText.includes('allerg')) {
    medSafety.push("Avoid known allergens; keep an updated allergy list; consider medical alert tag.");
    if (allergies || otherText.includes('allerg')) {
      diet.push("Use air purifier at home; wash bedding weekly in hot water to reduce allergens; maintain hydration.");
      medSafety.push("Keep antihistamines handy; track allergen exposure patterns.");
    }
  }

  // Blood group – practical notes (non-dietary)
  if (["AB-","AB+","B-","A-","O-"].includes(bloodGroup)) {
    medSafety.push(`Your blood group (${bloodGroup}) is less common in some regions; keep QR public card accessible in emergencies.`);
  }
  if (bloodGroup.endsWith("-")) {
    medSafety.push("If pregnant, discuss Rh incompatibility and anti-D prophylaxis with your obstetrician (if applicable).");
  }

  // Medications – naive checks
  if (meds.length) {
    const names = meds.map(m=> (m.name||"").toLowerCase());
    if (names.some(n => n.includes("warfarin"))) {
      diet.push("If on warfarin, keep Vitamin K intake consistent (leafy greens) and follow INR checks as advised.");
      tests.push({ title: "INR check", frequency: "per physician", suggestedDueISO: addMonths(new Date(), 1) });
    }
    medSafety.push("Review for duplicate therapies or expired medications; keep an up-to-date medication list.");
  }

  // Basic/OTC meds added under "Other" during registration
  const anyOther = Object.values(otherMeds).some(arr => Array.isArray(arr) && arr.length) || (otherList && otherList.length);
  if (anyOther) {
    medSafety.push("OTC guidance: use only as directed; review ingredients to avoid duplicates; consult a pharmacist/clinician when unsure.");
    general.push("You added medications to your profile. Keep an updated list and consider setting reminders so you don’t miss doses.");
  }
  // Simple heuristics on free-text list
  const text = (otherList || []).map(s=>String(s).toLowerCase());
  const has = (kw) => text.some(t=> t.includes(kw));
  if (has('paracetamol') || has('acetaminophen') || has('ibuprofen') || has('fever') || has('pain')) {
    medSafety.push("Pain/Fever: Avoid duplicate acetaminophen; keep within the maximum daily dose.");
  }
  if (has('cough') || has('syrup') || has('cold')) {
    medSafety.push("Cold/Cough: Avoid stacking combo products; consider sugar‑free syrups if you have diabetes.");
    if (conditions.has("BP")) medSafety.push("BP: Decongestants may raise BP—choose BP‑safe options.");
  }
  if (has('antacid') || has('omeprazole') || has('pantoprazole') || has('gas') || has('acid')) {
    medSafety.push("Digestive: Separate antacids/PPIs from other meds by a few hours to reduce interactions.");
  }
  if (has('cetirizine') || has('loratadine') || has('antihist')) {
    medSafety.push("Allergy: Even non‑drowsy antihistamines can sedate—test effect before driving.");
  }
  if ((otherMeds.painFever || []).length) {
    medSafety.push("Pain/Fever: Avoid taking multiple acetaminophen-containing products simultaneously; mind total daily dose.");
  }
  if ((otherMeds.coldCough || []).length) {
    medSafety.push("Cold/Cough: Avoid mixing multiple cough/cold combos; overlap of decongestants/antitussives is common.");
    if (conditions.has("BP")) medSafety.push("BP: Decongestants (pseudoephedrine/phenylephrine) may raise BP—prefer BP-safe options and check labels.");
    if (conditions.has("Diabetes")) medSafety.push("Diabetes: Prefer sugar‑free cough syrups to avoid glycemic spikes.");
  }
  if ((otherMeds.digestive || []).length) {
    medSafety.push("Digestive: Separate antacids from other medicines by a few hours to reduce interactions.");
  }
  if ((otherMeds.allergy || []).length) {
    medSafety.push("Allergy: Non‑drowsy antihistamines can still cause drowsiness—see how you react before driving.");
  }

  // De-duplicate and clean
  const uniq = (arr) => Array.from(new Set(arr.filter(Boolean)));
  return {
    diet: uniq(diet),
    activity: uniq(activity),
    medSafety: uniq(medSafety),
    general: uniq(general),
    tests: tests,
  };
}
