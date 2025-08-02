import { Component, HostListener } from '@angular/core';

@Component({
  selector: 'app-calculator',
  templateUrl: './calculator.component.html',
  styleUrls: ['./calculator.component.css']
})
export class CalculatorComponent {
  currentOperand: string = '';
  previousOperand: string = '';
  operation: string | undefined;
  overwrite: boolean = false;

  // Scientific Extras
  isScientificMode: boolean = false;
  angleMode: 'DEG' | 'RAD' = 'DEG';
  parenthesesCount: number = 0;

  appendNumber(number: string) {
    if (this.overwrite) {
      this.currentOperand = number;
      this.overwrite = false;
      return;
    }
    if (number === '.' && this.currentOperand.includes('.')) return;
    if (number === '0' && this.currentOperand === '0') return;

    // Parentheses support for scientific mode
    if (number === '(') this.parenthesesCount++;
    if (number === ')') this.parenthesesCount--;

    this.currentOperand = this.currentOperand === '0' ? number : this.currentOperand + number;
  }
  
  chooseOperation(operation: string) {
    if (this.currentOperand === '' && this.previousOperand === '') return;
    if (this.previousOperand === '') {
      this.previousOperand = this.currentOperand;
      this.currentOperand = '';
    } else if (this.currentOperand !== '') {
      this.compute();
      this.previousOperand = this.currentOperand;
      this.currentOperand = '';
    }
    this.operation = operation;
    this.overwrite = true;
  }

  // BOTH basic and scientific
  compute() {
    if (!this.isScientificMode) {
      let computation: number;
      const prev = parseFloat(this.previousOperand);
      const current = parseFloat(this.currentOperand);
      if (isNaN(prev) || isNaN(current)) return;
      switch (this.operation) {
        case '+': computation = prev + current; break;
        case '-': computation = prev - current; break;
        case '*': computation = prev * current; break;
        case '/': computation = prev / current; break;
        default: return;
      }
      this.currentOperand = computation.toString();
      this.operation = undefined;
      this.previousOperand = '';
      this.overwrite = true;
      return;
    }

    // Scientific mode eval
    let expression = this.currentOperand;
    try {
      expression = this.prepareExpression(expression);
      let result = this.evaluateExpression(expression);
      this.currentOperand = this.formatResult(result);
      this.operation = undefined;
      this.previousOperand = '';
      this.overwrite = true;
      this.parenthesesCount = 0;
    } catch (e) {
      this.currentOperand = "Syntax Error";
      this.overwrite = true;
    }
  }   

  clear() {
    this.currentOperand = '';
    this.previousOperand = '';
    this.operation = undefined;
    this.parenthesesCount = 0;
  }

  deleteNumber() {
    if (this.overwrite) {
      this.overwrite = false;
      this.currentOperand = '';
      return;
    }
    this.currentOperand = this.currentOperand.slice(0, -1);
    if (this.currentOperand === '') this.currentOperand = '0';
  }

  // --- Scientific calculator additions ---
  toggleScientificMode() {
    this.isScientificMode = !this.isScientificMode;
    if (!this.isScientificMode) {
      this.angleMode = 'DEG';
      this.parenthesesCount = 0;
    }
  }
  toggleAngleMode() {
    this.angleMode = this.angleMode === 'DEG' ? 'RAD' : 'DEG';
  }
  addFunction(func: string) {
    if (this.overwrite) {
      this.currentOperand = '';
      this.overwrite = false;
    }
    switch (func) {
      case 'sin': case 'cos': case 'tan':
      case 'asin': case 'acos': case 'atan':
      case 'log': case 'ln':
      case 'sqrt': case 'exp':
        this.currentOperand += func + '(';
        this.parenthesesCount++;
        break;
      case 'square':
        if (this.currentOperand) this.currentOperand = '(' + this.currentOperand + ')²';
        break;
      case 'pow':
        if (this.currentOperand) this.currentOperand += '^';
        break;
      case 'factorial':
        if (this.currentOperand) this.currentOperand += '!';
        break;
    }
  }
  addConstant(constant: string) {
    if (this.overwrite) {
      this.currentOperand = '';
      this.overwrite = false;
    }
    if (constant === 'pi') this.currentOperand += 'π';
    if (constant === 'e') this.currentOperand += 'e';
  }
  calculatePercentage() {
    if (!this.currentOperand || isNaN(Number(this.currentOperand))) return;
    this.currentOperand = (parseFloat(this.currentOperand) / 100).toString();
  }

  // All scientific parsing helpers
  private prepareExpression(expr: string): string {
    expr = expr.replace(/π/g, Math.PI.toString());
    expr = expr.replace(/e/g, Math.E.toString());
    expr = expr.replace(/×/g, '*');
    expr = expr.replace(/÷/g, '/');
    expr = expr.replace(/²/g, '^2');
    return expr;
  }
  private evaluateExpression(expr: string): number {
    // Trig functions
    expr = expr.replace(/(a?sin|a?cos|a?tan)\(([^()]+)\)/gi, (m, func, arg) => {
      let num = parseFloat(arg);
      if (['sin', 'cos', 'tan'].includes(func)) {
        if (this.angleMode === 'DEG') num = num * (Math.PI / 180);
      }
      let v;
      switch (func) {
        case 'sin': v = Math.sin(num); break;
        case 'cos': v = Math.cos(num); break;
        case 'tan': v = Math.tan(num); break;
        case 'asin': v = Math.asin(num); if (this.angleMode === 'DEG') v *= (180 / Math.PI); break;
        case 'acos': v = Math.acos(num); if (this.angleMode === 'DEG') v *= (180 / Math.PI); break;
        case 'atan': v = Math.atan(num); if (this.angleMode === 'DEG') v *= (180 / Math.PI); break;
      }
      return v !== undefined ? v.toString() : m;
    });
    // Log/ln
    expr = expr.replace(/ln\(([^()]+)\)/g, (m, arg) => Math.log(parseFloat(arg)).toString());
    expr = expr.replace(/log\(([^()]+)\)/g, (m, arg) => Math.log10(parseFloat(arg)).toString());
    // sqrt
    expr = expr.replace(/sqrt\(([^()]+)\)/g, (m, arg) => Math.sqrt(parseFloat(arg)).toString());
    // exp
    expr = expr.replace(/exp\(([^()]+)\)/g, (m, arg) => Math.exp(parseFloat(arg)).toString());
    // Factorial
    expr = expr.replace(/(\d+)!/g, (m, n) => this.factorial(parseInt(n)).toString());
    // Power x^y
    expr = expr.replace(/(\d+(?:\.\d+)?)\^(\d+(?:\.\d+)?)/g, (m, base, exp) =>
      Math.pow(parseFloat(base), parseFloat(exp)).toString()
    );
    return Function('"use strict";return (' + expr + ')')();
  }
  private factorial(n: number): number {
    if (n < 0) return NaN;
    let res = 1;
    for (let i = 2; i <= n; i++) res *= i;
    return res;
  }
  private formatResult(result: number): string {
    if (isNaN(result) || !isFinite(result)) return "Error";
    if (Math.abs(result) < 1e-8 || Math.abs(result) >= 1e8) return result.toExponential(6);
    return (Math.round(result * 1e10) / 1e10).toString();
  }

  // Flash button effect (visual)
  private flashButton(key: string) {
    const button = Array.from(document.querySelectorAll('button'))
      .find(btn => btn.textContent === key);
    button?.classList.add('key-pressed');
    setTimeout(() => button?.classList.remove('key-pressed'), 100);
  }

  // Enable keyboard shortcuts globally
  @HostListener('document:keydown', ['$event'])
  handleKeyPress(event: KeyboardEvent) {
    // First: is it a calculator key?
    if (this.isCalculatorKey(event.key)) {
      event.preventDefault();
      this.flashButton(event.key);

      if (/[0-9.]/.test(event.key)) {
        this.appendNumber(event.key);
      } else if (['+','-','*','/'].includes(event.key)) {
        this.chooseOperation(event.key);
      } else if (['=','Enter'].includes(event.key)) {
        this.compute();
      } else if (event.key === 'Escape') {
        this.clear();
      } else if (event.key === 'Backspace') {
        this.deleteNumber();
      }
    }
    // Scientific mode keyboard shortcuts
    if (this.isScientificMode) {
      const k = event.key.toLowerCase();
      if (k === 's') this.addFunction(event.shiftKey ? 'asin' : 'sin');
      else if (k === 'c') this.addFunction(event.shiftKey ? 'acos' : 'cos');
      else if (k === 't') this.addFunction(event.shiftKey ? 'atan' : 'tan');
      else if (k === 'l') this.addFunction(event.shiftKey ? 'ln' : 'log');
      else if (k === 'r') this.addFunction('sqrt');
      else if (k === 'p') this.addConstant('pi');
      else if (k === 'e') this.addConstant('e');
      else if (k === '!') this.addFunction('factorial');
      else if (k === '^') this.addFunction('pow');
      else if (k === '%') this.calculatePercentage();
      else if (k === '(' || k === ')') this.appendNumber(k);
    }
  }

  private isCalculatorKey(key: string): boolean {
    const basic = [
      '0', '1', '2', '3', '4', '5', '6', '7', '8', '9',
      '.', '+', '-', '*', '/', '=', 'Enter', 'Escape', 'Backspace'
    ];
    const sci = ['s','c','t','l','r','p','e','!','%','^','(',')'];
    return basic.includes(key) || (this.isScientificMode && sci.includes(key.toLowerCase()));
  }
  // Display helpers
  getPreviousOperandDisplay(): string {
    if (this.operation && this.previousOperand !== '') {
      return `${this.previousOperand} ${this.operation}`;
    }
    return this.previousOperand;
  }
  getCurrentOperandDisplay(): string {
    return this.currentOperand === '' ? '0' : this.currentOperand;
  }
}
