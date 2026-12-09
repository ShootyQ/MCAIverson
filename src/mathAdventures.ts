import type { GameId } from "./arcadeModel";
export type GameRoute = "play" | "race" | "farm" | "pinball";
export const mathAdventures: {
  route: GameRoute;
  id: GameId;
  title: string;
  description: string;
  tag: string;
  tone: string;
  icon: "rocket" | "flag" | "leaf" | "orbit";
}[] = [
  {
    route: "play",
    id: "earth",
    title: "Earth Defense",
    description: "Protect our planet, one multiplication fact at a time.",
    tag: "QUICK THINKING",
    tone: "sky",
    icon: "rocket",
  },
  {
    route: "race",
    id: "race",
    title: "Fact Racers",
    description: "Find your rhythm and race around the times tables.",
    tag: "BUILD YOUR CONFIDENCE",
    tone: "gold",
    icon: "flag",
  },
  {
    route: "farm",
    id: "farm",
    title: "Multiplication Farm",
    description:
      "Grow your mastery, collect animals, and make a farm your own.",
    tag: "GROW AT YOUR PACE",
    tone: "sage",
    icon: "leaf",
  },
  {
    route: "pinball",
    id: "pinball",
    title: "Number Pinball",
    description:
      "Solve a fact, launch the ball, and see where your learning takes you.",
    tag: "A LITTLE CHALLENGE",
    tone: "lilac",
    icon: "orbit",
  },
];
