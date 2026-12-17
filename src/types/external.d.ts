declare module 'pagedjs' {
  export class Previewer {
    preview(
      content: string,
      stylesheets: string[],
      renderTo: HTMLElement
    ): Promise<unknown>;
  }
}

declare module 'generate-maze' {
  export interface MazeCellRaw {
    x: number;
    y: number;
    top: boolean;
    left: boolean;
    bottom: boolean;
    right: boolean;
  }
  export default function generateMaze(
    width: number,
    height?: number,
    closed?: boolean,
    seed?: number
  ): MazeCellRaw[][];
}
