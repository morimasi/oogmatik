declare module 'glicko2.ts' {
    export interface Glicko2Options {
        tau?: number;
        rating?: number;
        rd?: number;
        vol?: number;
    }

    export class Player {
        getRating(): number;
        getRd(): number;
        getVol(): number;
    }

    export class Glicko2 {
        constructor(options?: Glicko2Options);
        makePlayer(rating?: number, rd?: number, vol?: number): Player;
        updateRatings(matches: Array<[Player, Player, number]>): void;
    }
}
