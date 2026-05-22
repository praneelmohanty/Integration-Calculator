const API_URL = "https://integration-calculator-hvjg.onrender.com/integrate";
const PREVIEW_URL = "https://integration-calculator-hvjg.onrender.com/preview";

const input = document.getElementById("expression");
const lowerInput = document.getElementById("lower");
const upperInput = document.getElementById("upper");
const button = document.getElementById("calcBtn");
const error = document.getElementById("error");
const visualization = document.getElementById("visualization");
const results = document.getElementById("results");

let previewTimer = null;
let previewRequestId = 0;

button.addEventListener("click", calculateIntegral);
input.addEventListener("input", updateLiveVisualization);
lowerInput.addEventListener("input", updateLiveVisualization);
upperInput.addEventListener("input", updateLiveVisualization);

input.addEventListener("keydown", function (e){
  if (e.key === "Enter") calculateIntegral();
});
lowerInput.addEventListener("keydown", function (e){
  if (e.key === "Enter") calculateIntegral();
});
upperInput.addEventListener("keydown", function (e){
  if (e.key === "Enter") calculateIntegral();
});

updateLiveVisualization();

function typesetElements(elements){
  if (window.MathJax && window.MathJax.typesetPromise){
    MathJax.typesetPromise(elements);
  }
}

function updateLiveVisualization(){
  const expression = input.value.trim();
  const lower = lowerInput.value.trim();
  const upper = upperInput.value.trim();

  if (previewTimer) clearTimeout(previewTimer);

  if (!expression){
    const lo = lower || "";
    const up = upper || "";
    if (lo || up){
      visualization.innerHTML = `\\(\\int_{${lo}}^{${up}} x \\, dx\\)`;
    }else{
      visualization.innerHTML = "\\(\\int x \\, dx\\)";
    }
    typesetElements([visualization]);
    return;
  }

  const currentRequestId = ++previewRequestId;

  previewTimer = setTimeout(async () => {
    try{
      const response = await fetch(PREVIEW_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ expression, lower, upper })
      });
      const data = await response.json();
      if (currentRequestId !== previewRequestId) return;
      const previewLatex = data.latex || "x";
      visualization.innerHTML = "\\(" + previewLatex + "\\)";
      typesetElements([visualization]);
    }catch (err){
      if (currentRequestId !== previewRequestId) return;
      const lo = lower || "";
      const up = upper || "";
      const intNotation = (lo || up)
        ? `\\int_{${lo}}^{${up}} ${expression} \\, dx`
        : `\\int ${expression} \\, dx`;
      visualization.innerHTML = "\\(" + intNotation + "\\)";
      typesetElements([visualization]);
    }
  }, 150);
}

function createResultCard(expressionLatex, integralLatex, isDefinite, lowerLatex, upperLatex) {
  const card = document.createElement("div");
  card.className = "result-card";

  const title = isDefinite ? "Definite integral result" : "Indefinite integral result";

  let integralDisplay;
  if (isDefinite) {
    integralDisplay = `\\(\\int_{${lowerLatex}}^{${upperLatex}} ${expressionLatex} \\, dx = ${integralLatex}\\)`;
  } else {
    integralDisplay = `\\(\\int ${expressionLatex} \\, dx = ${integralLatex}\\)`;
  }
  card.innerHTML = `
    <h2 class="result-card-title">${title}</h2>
    <div class="result-card-math">${integralDisplay}</div>
  `;

  results.innerHTML = "";
  results.appendChild(card);
  typesetElements([card]);
  card.scrollIntoView({ behavior: "smooth", block: "start" });
}

async function calculateIntegral() {
  const expression = input.value.trim();
  const lower = lowerInput.value.trim();
  const upper = upperInput.value.trim();
  let expressionToCalculate = expression;
  error.textContent = "";

  if (!expressionToCalculate) {
    expressionToCalculate = "sin(x)*cos(x)";
    input.value = expressionToCalculate;
    updateLiveVisualization();
  }
  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ expression: expressionToCalculate, lower, upper })
    });
    const data = await response.json();
    if (!response.ok) {
      updateLiveVisualization();
      error.textContent = data.error || "Something went wrong.";
      return;
    }

    const expressionLatex = data.expression_latex || data.expression;
    const integralLatex = data.integral_latex || data.integral;
    const isDefinite = data.is_definite;
    const lowerLatex = data.lower_latex || lower;
    const upperLatex = data.upper_latex || upper;

    // Update visualization to show the integral notation
    if (isDefinite) {
      visualization.innerHTML = `\\(\\int_{${lowerLatex}}^{${upperLatex}} ${expressionLatex} \\, dx\\)`;
    } else {
      visualization.innerHTML = `\\(\\int ${expressionLatex} \\, dx\\)`;
    }
    typesetElements([visualization]);
    createResultCard(expressionLatex, integralLatex, isDefinite, lowerLatex, upperLatex);
  }catch (err) {
    updateLiveVisualization();
    error.textContent = "Could not connect to the server.";
  }
}