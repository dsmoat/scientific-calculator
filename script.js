const hasDocument = typeof document !== 'undefined';
const display = hasDocument ? document.getElementById('display') : null;
const historyDisplay = hasDocument ? document.getElementById('history') : null;
const keypad = hasDocument ? document.querySelector('.keypad') : null;

let expression = '';

const FUNCTIONS = {
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  sqrt: Math.sqrt,
  log: Math.log10,
  ln: Math.log,
};

function updateDisplay(value = expression) {
  if (display) display.textContent = value || '0';
}

function appendValue(value) {
  if (display && display.textContent === 'Error') {
    expression = '';
    if (historyDisplay) historyDisplay.textContent = '';
  }
  expression += value;
  updateDisplay();
}

function clearCalculator() {
  expression = '';
  if (historyDisplay) historyDisplay.textContent = '';
  updateDisplay();
}

function backspace() {
  expression = expression.slice(0, -1);
  updateDisplay();
}

function toggleSign() {
  if (!expression) return;
  const match = expression.match(/(-?\d*\.?\d+)$/);
  if (!match) return;
  const number = match[0];
  const start = expression.slice(0, -number.length);
  expression = number.startsWith('-')
    ? start + number.slice(1)
    : `${start}(-${number})`;
  updateDisplay();
}

function sanitizeExpression(input) {
  return input
    .replace(/÷/g, '/')
    .replace(/×/g, '*')
    .replace(/−/g, '-')
    .replace(/√/g, 'sqrt')
    .replace(/π/g, String(Math.PI));
}

function replacePercent(input) {
  return input.replace(/(\d+(?:\.\d+)?)%/g, '($1/100)');
}

function prepareExpression(input) {
  const words = input.match(/[A-Za-z]+/g) || [];
  if (!words.every((word) => Object.hasOwn(FUNCTIONS, word))) {
    throw new Error('Invalid function');
  }
  let prepared = sanitizeExpression(input);
  prepared = replacePercent(prepared);
  prepared = prepared.replace(/\^/g, '**');
  prepared = prepared.replace(/\b(sin|cos|tan|sqrt|log|ln)\s*\(/g, 'FUNCTIONS.$1(');
  if (/[^0-9+\-*/().\s,A-Za-z]/.test(prepared)) {
    throw new Error('Invalid characters');
  }
  return prepared;
}

function calculateExpression(input) {
  if (!input.trim()) return '';
  const prepared = prepareExpression(input);
  const result = Function('FUNCTIONS', `'use strict'; return (${prepared});`)(FUNCTIONS);
  if (!Number.isFinite(result)) throw new Error('Invalid result');
  return Number.parseFloat(result.toPrecision(12)).toString();
}

function calculate() {
  try {
    const result = calculateExpression(expression);
    if (result === '') return;
    if (historyDisplay) historyDisplay.textContent = expression;
    expression = result;
    updateDisplay(result);
  } catch (error) {
    if (historyDisplay) historyDisplay.textContent = expression;
    expression = '';
    updateDisplay('Error');
  }
}

function handleAction(action) {
  if (action === 'clear') clearCalculator();
  if (action === 'backspace') backspace();
  if (action === 'calculate') calculate();
  if (action === 'toggle-sign') toggleSign();
}

if (keypad) {
  keypad.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.value) appendValue(button.dataset.value);
    if (button.dataset.action) handleAction(button.dataset.action);
  });
}

if (hasDocument) {
  document.addEventListener('keydown', (event) => {
    const { key } = event;
    if (/^[0-9.+\-*/^()%]$/.test(key) || /^[a-z]$/i.test(key)) {
      event.preventDefault();
      appendValue(key);
      return;
    }
    if (key === 'Enter' || key === '=') {
      event.preventDefault();
      calculate();
      return;
    }
    if (key === 'Backspace') {
      event.preventDefault();
      backspace();
      return;
    }
    if (key === 'Delete' || key === 'Escape') {
      event.preventDefault();
      clearCalculator();
    }
  });
}

if (typeof module !== 'undefined') {
  module.exports = { calculateExpression, prepareExpression };
}
