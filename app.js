const UNIT_MAP = {
  oz: 29.5735,
  ml: 1,
  l: 1000,
  tsp: 4.92892,
  tbsp: 14.7868,
  dash: 0.62,
  squint: 0.217,
  barspoon: 2.46,
  shot: 44.36025,
  jigger: 44.36025,
  cup: 236.588,
  pint: 473.176,
  qt: 946.353,
  quart: 946.353,
  gal: 3785.41,
  gallon: 3785.41,
  bottle750: 750,
  bottle: 750,
  "1.75l": 1750,
  liter: 1000,
  "750ml": 750,
  "1l": 1000,
};

const PACKAGE_SIZES = [
  { label: "50 mL mini", ml: 50 },
  { label: "200 mL half-pint", ml: 200 },
  { label: "375 mL half bottle", ml: 375 },
  { label: "750 mL standard", ml: 750 },
  { label: "4 oz bitters", ml: 118.294 },
  { label: "6.7 oz bitters", ml: 198.0 },
  { label: "1 L", ml: 1000 },
  { label: "1.75 L handle", ml: 1750 },
  { label: "3 L magnum", ml: 3000 },
];

const presetRecipes = {
  manhattan: [
    { id: crypto.randomUUID(), name: "Rye whiskey", amount: 2, unit: "oz", type: "spirit" },
    { id: crypto.randomUUID(), name: "Sweet vermouth", amount: 0.75, unit: "oz", type: "vermouth" },
    { id: crypto.randomUUID(), name: "Angostura bitters", amount: 2, unit: "dash", type: "bitters" },
  ],
  negroni: [
    { id: crypto.randomUUID(), name: "Gin", amount: 1, unit: "oz", type: "spirit" },
    { id: crypto.randomUUID(), name: "Sweet vermouth", amount: 1, unit: "oz", type: "vermouth" },
    { id: crypto.randomUUID(), name: "Campari", amount: 1, unit: "oz", type: "liqueur" },
  ],
  "old-fashioned": [
    { id: crypto.randomUUID(), name: "Bourbon", amount: 2, unit: "oz", type: "spirit" },
    { id: crypto.randomUUID(), name: "Sugar syrup", amount: 0.25, unit: "oz", type: " mixer" },
    { id: crypto.randomUUID(), name: "Bitters", amount: 2, unit: "dash", type: "bitters" },
    { id: crypto.randomUUID(), name: "Orange peel", amount: 1, unit: "dash", type: "garnish" },
  ],
};

const ingredientList = document.getElementById("ingredient-list");
const cocktailNameInput = document.getElementById("cocktail-name");
const batchMultiplierInput = document.getElementById("batch-multiplier");
const dilutionPercentSelect = document.getElementById("dilution-percent");
const savedRecipeSelect = document.getElementById("saved-recipe-select");
const savedRecipeValueEl = document.getElementById("saved-recipe-value");
const savedRecipeMenuEl = document.getElementById("saved-recipe-menu");
const saveRecipeButton = document.getElementById("save-recipe");
const savedBatchSelect = document.getElementById("saved-batch-select");
const saveBatchButton = document.getElementById("save-batch");
const batchNameRow = document.getElementById("batch-name-row");
const batchNameInput = document.getElementById("batch-name-input");
const confirmSaveBatchButton = document.getElementById("confirm-save-batch");
const singleDrinkVolumeEl = document.getElementById("single-drink-volume");
const batchTotalVolumeEl = document.getElementById("batch-total-volume");
const batchDisplayUnitSelect = document.getElementById("batch-display-unit");
const servingsCountEl = document.getElementById("servings-count");
const totalBottleCountEl = document.getElementById("total-bottle-count");
const bottleSizeSelect = document.getElementById("bottle-size-select");
const bottleSummaryEl = document.getElementById("bottle-summary");
const ingredientBreakdownEl = document.getElementById("ingredient-breakdown");
const batchWarningEl = document.getElementById("batch-warning");
const convertAmountInput = document.getElementById("convert-amount");
const convertFromSelect = document.getElementById("convert-from");
const convertToSelect = document.getElementById("convert-to");
const converterResultEl = document.getElementById("converter-result");

function generateId() {
  return `row-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
}

function getIngredientUnitOptions() {
  const units = [
    { value: "ml", label: "mL" },
    { value: "oz", label: "Ounces" },
    { value: "dash", label: "Dash" },
    { value: "squint", label: "Squint" },
    { value: "tbsp", label: "tbsp" },
    { value: "tsp", label: "tsp" },
    { value: "barspoon", label: "Barspoon" },
  ];

  return units
    .map(({ value, label }) => `<option value="${value}">${label}</option>`)
    .join("");
}

function getUnitOptions() {
  const units = Object.entries(UNIT_MAP)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([value]) => `<option value="${value}">${value}</option>`)
    .join("");
  return units;
}

function unitToMl(amount, unit) {
  const normalizedUnit = String(unit || "ml").trim().toLowerCase();
  const unitValue = UNIT_MAP[normalizedUnit];

  if (unitValue === undefined) {
    return Number(amount) || 0;
  }

  return Number(amount) * unitValue;
}

function convertBetweenUnits(amount, fromUnit, toUnit) {
  const valueInMl = unitToMl(amount, fromUnit);
  const targetValue = UNIT_MAP[String(toUnit).trim().toLowerCase()];

  if (targetValue === undefined) {
    return valueInMl;
  }

  return valueInMl / targetValue;
}

function roundToNearestFiveCents(value) {
  if (!Number.isFinite(value)) return 0;
  return Math.round(value / 0.05) * 0.05;
}

function formatNumber(value) {
  if (!Number.isFinite(value)) return "0";
  const roundedValue = roundToNearestFiveCents(value);
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
  }).format(roundedValue);
}

function formatVolume(valueMl, unit = "ml") {
  const value = unitToMl(1, unit);
  const normalizedVolume = valueMl / value;
  return `${formatNumber(normalizedVolume)} ${unit}`;
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function getIngredientRows() {
  return Array.from(ingredientList.querySelectorAll(".ingredient-row")).map((rowElement) => ({
    id: rowElement.dataset.id,
    name: rowElement.querySelector(".ingredient-name").value.trim() || "Unnamed ingredient",
    amount: Number(rowElement.querySelector(".ingredient-amount").value) || 0,
    unit: rowElement.querySelector(".ingredient-unit").value,
    type: rowElement.querySelector(".ingredient-type").value,
  }));
}

function renderIngredients(rows = []) {
  ingredientList.innerHTML = rows
    .map(
      (ingredient) => `
        <div class="ingredient-row" data-id="${ingredient.id}">
          <input class="ingredient-name" type="text" value="${escapeHtml(ingredient.name)}" aria-label="Ingredient name" />
          <input class="ingredient-amount" type="number" min="0" step="0.01" value="${ingredient.amount}" aria-label="Ingredient amount" />
          <select class="ingredient-unit" aria-label="Ingredient unit">
            ${getIngredientUnitOptions().replace(
              new RegExp(`value="${ingredient.unit}"`, "i"),
              `value="${ingredient.unit}" selected`
            )}
          </select>
          <select class="ingredient-type" aria-label="Ingredient type">
            <option value="spirit" ${ingredient.type === "spirit" ? "selected" : ""}>Spirit</option>
            <option value="liqueur" ${ingredient.type === "liqueur" ? "selected" : ""}>Liqueur</option>
            <option value="vermouth" ${ingredient.type === "vermouth" ? "selected" : ""}>Vermouth</option>
            <option value="mixer" ${ingredient.type === "mixer" ? "selected" : ""}>Mixer</option>
            <option value="bitters" ${ingredient.type === "bitters" ? "selected" : ""}>Bitters</option>
            <option value="garnish" ${ingredient.type === "garnish" ? "selected" : ""}>Garnish</option>
          </select>
          <button class="remove-ingredient" type="button">Remove</button>
        </div>
      `
    )
    .join("");
}

function getSavedRecipes() {
  const stored = localStorage.getItem("batch-buddy-saved-recipes");
  if (!stored) {
    return {
      manhattan: { name: "Manhattan", ingredients: presetRecipes.manhattan },
      negroni: { name: "Negroni", ingredients: presetRecipes.negroni },
      "old-fashioned": { name: "Old Fashioned", ingredients: presetRecipes["old-fashioned"] },
    };
  }

  try {
    const parsed = JSON.parse(stored);
    return parsed;
  } catch {
    return {
      manhattan: { name: "Manhattan", ingredients: presetRecipes.manhattan },
      negroni: { name: "Negroni", ingredients: presetRecipes.negroni },
      "old-fashioned": { name: "Old Fashioned", ingredients: presetRecipes["old-fashioned"] },
    };
  }
}

function persistSavedRecipes(recipes) {
  localStorage.setItem("batch-buddy-saved-recipes", JSON.stringify(recipes));
}

function getSavedBatches() {
  const stored = localStorage.getItem("batch-buddy-saved-batches");
  if (!stored) return {};

  try {
    const parsed = JSON.parse(stored);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function persistSavedBatches(batches) {
  localStorage.setItem("batch-buddy-saved-batches", JSON.stringify(batches));
}

function normalizeRecipe(recipeEntry) {
  if (Array.isArray(recipeEntry)) {
    return { name: "Custom recipe", ingredients: recipeEntry };
  }

  if (recipeEntry && Array.isArray(recipeEntry.ingredients)) {
    return {
      name: recipeEntry.name || "Custom recipe",
      ingredients: recipeEntry.ingredients,
    };
  }

  return { name: "Custom recipe", ingredients: [] };
}

function normalizeBatchEntry(batchEntry) {
  if (Array.isArray(batchEntry)) {
    return {
      name: "Custom batch",
      cocktailName: "Custom batch",
      multiplier: 1,
      dilutionPercent: 0,
      bottleSize: Number(bottleSizeSelect.value) || 750,
      ingredients: batchEntry,
    };
  }

  if (batchEntry && Array.isArray(batchEntry.ingredients)) {
    return {
      name: batchEntry.name || batchEntry.cocktailName || "Custom batch",
      cocktailName: batchEntry.cocktailName || batchEntry.name || "Custom batch",
      multiplier: Number(batchEntry.multiplier) || 1,
      dilutionPercent: Number(batchEntry.dilutionPercent) || 0,
      bottleSize: Number(batchEntry.bottleSize) || Number(bottleSizeSelect.value) || 750,
      ingredients: batchEntry.ingredients,
    };
  }

  return {
    name: "Custom batch",
    cocktailName: "Custom batch",
    multiplier: 1,
    dilutionPercent: 0,
    bottleSize: Number(bottleSizeSelect.value) || 750,
    ingredients: [],
  };
}

function loadPreset(name) {
  const recipeLookup = getSavedRecipes();
  const presetRecipe = presetRecipes[name];
  const savedRecipe = recipeLookup[name];
  const recipeSource = savedRecipe || { name: name.charAt(0).toUpperCase() + name.slice(1), ingredients: presetRecipe || [] };
  const recipe = normalizeRecipe(recipeSource);

  if (!recipe.ingredients.length) return;

  cocktailNameInput.value = recipe.name;
  renderIngredients(recipe.ingredients.map((item) => ({ ...item, id: generateId() })));
  updateSummary();
}

function getCurrentBatch() {
  const name = cocktailNameInput.value.trim() || "Custom batch";
  const key = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "custom-batch";

  return {
    key,
    name,
    cocktailName: name,
    multiplier: Number(batchMultiplierInput.value) || 1,
    dilutionPercent: Number(dilutionPercentSelect.value) || 0,
    bottleSize: Number(bottleSizeSelect.value) || 750,
    ingredients: getIngredientRows().map((row) => ({
      id: row.id,
      name: row.name,
      amount: row.amount,
      unit: row.unit,
      type: row.type,
    })),
  };
}

function syncSavedBatchOptions(selectedKey = "") {
  const batches = getSavedBatches();
  const entries = Object.entries(batches);

  if (!entries.length) {
    savedBatchSelect.innerHTML = '<option value="">No saved batches</option>';
    savedBatchSelect.value = "";
    return;
  }

  savedBatchSelect.innerHTML = entries
    .map(([key, batch]) => {
      const normalized = normalizeBatchEntry(batch);
      return `<option value="${escapeHtml(key)}">${escapeHtml(normalized.cocktailName || normalized.name)}</option>`;
    })
    .join("");

  if (selectedKey && batches[selectedKey]) {
    savedBatchSelect.value = selectedKey;
  } else {
    savedBatchSelect.value = entries[0][0];
  }
}

function loadBatch(key) {
  const batches = getSavedBatches();
  const savedBatch = batches[key];
  if (!savedBatch) return;

  const batch = normalizeBatchEntry(savedBatch);
  if (!batch.ingredients.length) return;

  const recipeLookup = getSavedRecipes();
  const recipe = normalizeRecipe(recipeLookup[key] || { name: batch.cocktailName || batch.name || "Custom batch", ingredients: batch.ingredients });

  cocktailNameInput.value = recipe.name || batch.cocktailName || batch.name || "Custom batch";
  batchMultiplierInput.value = batch.multiplier || 1;
  dilutionPercentSelect.value = String(batch.dilutionPercent ?? 0);
  bottleSizeSelect.value = String(batch.bottleSize || Number(bottleSizeSelect.value) || 750);
  renderIngredients((recipe.ingredients || batch.ingredients).map((ingredient) => ({ ...ingredient, id: generateId() })));
  updateSummary();
}

function buildEquivalentSelectMarkup(batchMl, labelPrefix = "Equivalent") {
  return `
    <select class="equivalent-select" aria-label="${labelPrefix}">
      ${PACKAGE_SIZES.map((pkg) => {
        const bottles = batchMl / pkg.ml;
        return `<option value="${pkg.ml}" ${pkg.ml === 750 ? "selected" : ""}>${formatNumber(bottles)} × ${pkg.label}</option>`;
      }).join("")}
    </select>
  `;
}

function updateSummary() {
  const rows = getIngredientRows();
  const batchMultiplier = Number(batchMultiplierInput.value) || 1;
  const dilutionPercent = Number(dilutionPercentSelect.value) || 0;
  const selectedBottleSize = Number(bottleSizeSelect.value) || 750;
  const singleTotalMl = rows.reduce((sum, row) => sum + unitToMl(row.amount, row.unit), 0);
  const baseBatchMl = singleTotalMl * batchMultiplier;
  const dilutionWaterMl = baseBatchMl * (dilutionPercent / 100);
  const batchTotalMl = baseBatchMl + dilutionWaterMl;
  const servings = Math.max(1, Math.round(batchMultiplier));
  const singleDrinkWithDilutionMl = singleTotalMl * (1 + dilutionPercent / 100);

  singleDrinkVolumeEl.textContent = formatVolume(singleDrinkWithDilutionMl, "oz");
  batchTotalVolumeEl.textContent = formatVolume(batchTotalMl, batchDisplayUnitSelect.value || "oz");
  servingsCountEl.textContent = String(servings);
  totalBottleCountEl.textContent = `${formatNumber(batchTotalMl / selectedBottleSize)} × ${selectedBottleSize} mL`;

  const totalPackageLabel = PACKAGE_SIZES.map((pkg) => {
    const count = batchTotalMl / pkg.ml;
    return `
      <div class="package-item">
        <span>${pkg.label}</span>
        <span class="value">${formatNumber(count)} ×</span>
      </div>
    `;
  }).join("");

  if (bottleSummaryEl) {
    bottleSummaryEl.innerHTML = totalPackageLabel;
  }

  const ingredientRows = rows
    .map((row) => {
      const singleMl = unitToMl(row.amount, row.unit);
      const batchMl = singleMl * batchMultiplier;

      return `
        <tr>
          <td>${escapeHtml(row.name)}</td>
          <td>${formatVolume(singleMl, "oz")}</td>
          <td>${formatVolume(batchMl, "oz")}</td>
          <td>${buildEquivalentSelectMarkup(batchMl, `Equivalent for ${escapeHtml(row.name)}`)}</td>
        </tr>
      `;
    })
    .join("");

  const dilutionRow = dilutionPercent > 0
    ? `
      <tr>
        <td>Water for dilution</td>
        <td>${formatVolume(singleTotalMl * (dilutionPercent / 100), "oz")}</td>
        <td>${formatVolume(dilutionWaterMl, "oz")}</td>
        <td>${buildEquivalentSelectMarkup(dilutionWaterMl, "Equivalent for water dilution")}</td>
      </tr>
    `
    : "";

  ingredientBreakdownEl.innerHTML = ingredientRows + dilutionRow;

  if (batchTotalMl > 4200) {
    const dilutionMessage = dilutionPercent > 0 ? ` Includes ${dilutionPercent}% dilution, adding ${formatVolume(dilutionWaterMl, "oz")} water.` : "";
    batchWarningEl.textContent = `Large batch: ${formatNumber(batchTotalMl / 1000)} L total.${dilutionMessage}`;
  } else if (batchTotalMl < 300) {
    const dilutionMessage = dilutionPercent > 0 ? ` Includes ${formatVolume(dilutionWaterMl, "oz")} water.` : "";
    batchWarningEl.textContent = `Small batch: ${formatNumber(batchTotalMl / 1000)} L total.${dilutionMessage}`;
  } else {
    batchWarningEl.textContent = dilutionPercent > 0
      ? `${dilutionPercent}% dilution added: ${formatVolume(dilutionWaterMl, "oz")} water included.`
      : "";
  }
}

function updateConverter() {
  const amount = Number(convertAmountInput.value) || 0;
  const fromUnit = convertFromSelect.value;
  const toUnit = convertToSelect.value;
  const converted = convertBetweenUnits(amount, fromUnit, toUnit);
  converterResultEl.textContent = `${formatNumber(amount)} ${fromUnit} = ${formatNumber(converted)} ${toUnit}`;
}

let selectedRecipeKey = "manhattan";

function syncRecipeOptions() {
  const recipes = getSavedRecipes();
  const entries = Object.entries(recipes);

  savedRecipeMenuEl.innerHTML = entries
    .map(([key, value]) => {
      const recipe = normalizeRecipe(value);
      const isSelected = key === selectedRecipeKey;
      return `
        <button type="button" class="recipe-option ${isSelected ? "is-selected" : ""}" data-recipe-key="${key}">
          <span>${recipe.name}</span>
          <span class="recipe-delete" data-delete-key="${key}" aria-label="Delete ${recipe.name}">×</span>
        </button>
      `;
    })
    .join("");

  if (!entries.length) {
    savedRecipeValueEl.textContent = "No saved recipes";
    selectedRecipeKey = "";
    return;
  }

  const firstEntry = entries.find(([key]) => key === selectedRecipeKey) || entries[0];
  selectedRecipeKey = firstEntry[0];
  const selectedRecipe = normalizeRecipe(firstEntry[1]);
  savedRecipeValueEl.textContent = selectedRecipe.name;
  savedRecipeSelect.setAttribute("aria-expanded", "false");
  savedRecipeSelect.classList.remove("open");
}

function attachGlobalListeners() {
  ingredientList.addEventListener("input", updateSummary);
  ingredientList.addEventListener("change", updateSummary);
  ingredientList.addEventListener("click", (event) => {
    if (event.target.classList.contains("remove-ingredient")) {
      const row = event.target.closest(".ingredient-row");
      if (row) {
        row.remove();
        updateSummary();
      }
    }
  });

  batchMultiplierInput.addEventListener("input", updateSummary);
  dilutionPercentSelect.addEventListener("change", updateSummary);
  bottleSizeSelect.addEventListener("change", updateSummary);
  batchDisplayUnitSelect.addEventListener("change", updateSummary);
  document.getElementById("add-ingredient").addEventListener("click", () => {
    const nextRow = {
      id: generateId(),
      name: "New ingredient",
      amount: 1,
      unit: "oz",
      type: "spirit",
    };
    const currentRows = [...getIngredientRows(), nextRow];
    renderIngredients(currentRows);
    updateSummary();
  });

  saveRecipeButton.addEventListener("click", () => {
    const recipeName = cocktailNameInput.value.trim() || "Custom recipe";
    const recipeKey = recipeName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "custom-recipe";
    const recipes = getSavedRecipes();
    recipes[recipeKey] = {
      name: recipeName,
      ingredients: getIngredientRows().map((row) => ({
        id: generateId(),
        name: row.name,
        amount: row.amount,
        unit: row.unit,
        type: row.type,
      })),
    };
    selectedRecipeKey = recipeKey;
    persistSavedRecipes(recipes);
    syncRecipeOptions();
    loadPreset(recipeKey);
  });

  saveBatchButton.addEventListener("click", () => {
    const batch = getCurrentBatch();
    batchNameRow.classList.remove("hidden");
    batchNameInput.value = batch.name || "Custom batch";
    batchNameInput.focus();
    batchNameInput.select();
  });

  confirmSaveBatchButton.addEventListener("click", () => {
    const trimmedName = batchNameInput.value.trim();
    if (!trimmedName) {
      batchNameInput.focus();
      batchNameInput.select();
      return;
    }

    const batch = getCurrentBatch();
    const batches = getSavedBatches();
    const batchKey = trimmedName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "custom-batch";

    const recipes = getSavedRecipes();
    recipes[batchKey] = {
      name: trimmedName,
      ingredients: batch.ingredients.map((row) => ({
        id: row.id,
        name: row.name,
        amount: row.amount,
        unit: row.unit,
        type: row.type,
      })),
    };
    persistSavedRecipes(recipes);
    selectedRecipeKey = batchKey;
    syncRecipeOptions();
    loadPreset(batchKey);

    batches[batchKey] = {
      name: trimmedName,
      cocktailName: trimmedName,
      multiplier: batch.multiplier,
      dilutionPercent: batch.dilutionPercent,
      bottleSize: batch.bottleSize,
      ingredients: batch.ingredients,
    };
    persistSavedBatches(batches);
    syncSavedBatchOptions(batchKey);
    batchNameRow.classList.add("hidden");
  });

  batchNameInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      confirmSaveBatchButton.click();
    }
  });

  savedBatchSelect.addEventListener("change", (event) => {
    const key = event.target.value;
    if (!key) return;
    loadBatch(key);
  });

  savedRecipeSelect.addEventListener("click", () => {
    const isOpen = savedRecipeSelect.classList.toggle("open");
    savedRecipeSelect.setAttribute("aria-expanded", String(isOpen));
  });

  savedRecipeSelect.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " " || event.key === "ArrowDown") {
      event.preventDefault();
      const isOpen = savedRecipeSelect.classList.toggle("open");
      savedRecipeSelect.setAttribute("aria-expanded", String(isOpen));
    }
  });

  savedRecipeMenuEl.addEventListener("click", (event) => {
    const deleteTarget = event.target.closest(".recipe-delete");
    if (deleteTarget) {
      event.stopPropagation();
      const key = deleteTarget.getAttribute("data-delete-key");
      const recipes = getSavedRecipes();
      delete recipes[key];
      persistSavedRecipes(recipes);
      const entries = Object.entries(recipes);
      selectedRecipeKey = entries.length ? entries[0][0] : "";
      syncRecipeOptions();
      if (selectedRecipeKey) {
        loadPreset(selectedRecipeKey);
      }
      return;
    }

    const option = event.target.closest(".recipe-option");
    if (!option) return;

    const key = option.getAttribute("data-recipe-key");
    selectedRecipeKey = key;
    syncRecipeOptions();
    loadPreset(key);
    savedRecipeSelect.classList.remove("open");
    savedRecipeSelect.setAttribute("aria-expanded", "false");
  });

  document.addEventListener("click", (event) => {
    if (!savedRecipeSelect.contains(event.target)) {
      savedRecipeSelect.classList.remove("open");
      savedRecipeSelect.setAttribute("aria-expanded", "false");
    }
  });

  convertAmountInput.addEventListener("input", updateConverter);
  convertFromSelect.addEventListener("change", updateConverter);
  convertToSelect.addEventListener("change", updateConverter);
  document.getElementById("convert-btn").addEventListener("click", updateConverter);
}

function setupUnitSelector() {
  const options = getUnitOptions();
  convertFromSelect.innerHTML = options;
  convertToSelect.innerHTML = options;
  convertFromSelect.value = "oz";
  convertToSelect.value = "ml";
}

function init() {
  setupUnitSelector();
  syncRecipeOptions();
  syncSavedBatchOptions();
  renderIngredients(presetRecipes.manhattan.map((item) => ({ ...item, id: generateId() })));
  attachGlobalListeners();
  updateSummary();
  updateConverter();
}

init();
