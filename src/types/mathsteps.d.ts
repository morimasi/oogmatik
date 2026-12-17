declare module 'mathsteps' {
  export interface MathStep {
    changeType: string;
    oldNode?: { toString(): string } | null;
    newNode?: { toString(): string } | null;
    oldEquation?: { ascii(): string } | null;
    newEquation?: { ascii(): string } | null;
    substeps: MathStep[];
  }

  export function simplifyExpression(expr: string): MathStep[];
  export function solveEquation(equation: string): MathStep[];
}
