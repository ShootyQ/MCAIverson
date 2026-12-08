export type Grade = "3" | "4";
export type SpellingGroup = "blue" | "red";
export interface Activity {
  id: string;
  title: string;
  category: string;
  description: string;
  icon: string;
}
export interface Week {
  id: string;
  label: string;
  theme: string;
  announcement: string;
  verse: string;
  reference: string;
  translation: string;
  spelling: Record<SpellingGroup, string[]>;
  progressKey?: string;
  sample?: boolean;
  learning?: { subject: string; topic: string }[];
  raffleNote?: string;
  activities: Activity[];
  reminders: string[];
}
export const weeks: Week[] = [
  {
    id: "2026-12-07",
    progressKey: "2026-12-07-week15",
    label: "Week 15 · December 7–11, 2026",
    theme: "This week: Walking Through the Red Sea",
    announcement:
      "Practice your memory verse and spelling group’s words, explore this week’s learning, and choose an un-homework activity below.",
    verse:
      "It was by faith that the people crossed the Red Sea as if it were dry land. The Egyptians also tried to do it, but they were drowned.",
    reference: "Hebrews 11:29",
    translation: "",
    spelling: {
      blue: [
        "Trust",
        "School",
        "Farther",
        "Keep",
        "Tree",
        "Never",
        "Start",
        "City",
      ],
      red: [
        "Describe",
        "Transcript",
        "Spectator",
        "Respect",
        "Literacy",
        "Literally",
        "Visual",
        "Invisible",
      ],
    },
    activities: [
      {
        id: "week15-factors",
        title: "Find the missing factors",
        category: "CHOICE #1 · MATH",
        description:
          "Find the missing factors: ___ × 3 = 27; 2 × ___ = 18; ___ × 5 = 45; 3 × ___ = 9.",
        icon: "star",
      },
      {
        id: "week15-bookmark",
        title: "Create a book-inspired bookmark",
        category: "CHOICE #2 · READING",
        description:
          "Read a book. Create a bookmark with illustrations and a short summary of the book.",
        icon: "book",
      },
      {
        id: "week15-flower",
        title: "A flower’s life in a comic",
        category: "CHOICE #3 · SCIENCE",
        description: "Create a comic strip about the life cycle of a flower.",
        icon: "pencil",
      },
      {
        id: "week15-outside",
        title: "Notice our impact outdoors",
        category: "CHOICE #4 · EXPLORE",
        description:
          "Go outside. Find one place that humans have had an impact on. Then, find another place that humans have not touched.",
        icon: "leaf",
      },
      {
        id: "week15-advocate",
        title: "Practice asking for help",
        category: "CHOICE #5 · CONNECT",
        description:
          "Talk with an adult about how you can advocate for yourself if you feel like you need more help to understand something you’re learning in class.",
        icon: "heart",
      },
    ],
    raffleNote:
      "Fill out 1 raffle ticket for each choice you completed. Return to school and enter to win! Use the paper tickets with your student name and grown-up signature.",
    reminders: [
      "Dec. 10 · MCA Christmas Program",
      "Dec. 17 · Field Trip",
      "Dec. 18 · Half Day",
      "Dec. 21–Jan. 1 · Christmas Break",
    ],
    learning: [
      { subject: "Bible", topic: "Walking Through the Red Sea" },
      { subject: "Morphology", topic: "Review" },
      { subject: "Reading", topic: "Far From Shore" },
      { subject: "Writing", topic: "Narratives" },
      { subject: "Grammar", topic: "Modal Auxiliary Verbs" },
      { subject: "Math · 3rd grade", topic: "Multiplication Facts" },
      { subject: "Math · 4th grade", topic: "Multiply by 2-Digit Numbers" },
      { subject: "Science", topic: "Ecology" },
      { subject: "Social Studies", topic: "The Southwest Region" },
    ],
  },
  {
    id: "2026-11-30",
    sample: true,
    label: "November 30–December 4, 2026",
    theme: "There’s wonder everywhere.",
    announcement:
      "A week of curiosity, good questions, and discoveries big and small.",
    verse:
      "This is the day which the LORD hath made; we will rejoice and be glad in it.",
    reference: "Psalm 118:24",
    translation: "KJV",
    spelling: {
      blue: [
        "wonder",
        "winter",
        "little",
        "notice",
        "bright",
        "question",
        "nature",
        "learn",
      ],
      red: [
        "discover",
        "curiosity",
        "observe",
        "question",
        "beautiful",
        "season",
        "exploration",
        "creation",
      ],
    },
    activities: [
      {
        id: "observe",
        title: "A backyard discovery",
        category: "EXPLORE",
        description:
          "Draw something interesting you find outdoors and describe it in three words.",
        icon: "leaf",
      },
      {
        id: "story",
        title: "Share a favorite story",
        category: "READ",
        description: "Read a favorite story aloud to someone at home.",
        icon: "book",
      },
      {
        id: "build",
        title: "Build a tiny invention",
        category: "CREATE",
        description:
          "Use recycled materials to build something useful. Explain your invention.",
        icon: "pencil",
      },
      {
        id: "thanks",
        title: "Say a special thank-you",
        category: "CONNECT",
        description: "Tell someone why you appreciate them.",
        icon: "heart",
      },
      {
        id: "count",
        title: "Find a pattern",
        category: "DISCOVER",
        description:
          "Find and draw three patterns in your home or neighborhood.",
        icon: "star",
      },
    ],
    reminders: ["Keep asking wonderful questions."],
  },
];
export interface Resource {
  name: string;
  subject: string;
  description: string;
  url: string;
  initials: string;
  color: string;
}
export const resources: Resource[] = [
  [
    "IXL",
    "Math",
    "A little practice, a lot of growth.",
    "https://www.ixl.com/signin/minnetonkasda",
    "ixl",
    "green",
  ],
  [
    "Epic!",
    "Reading",
    "Your next favorite book is waiting.",
    "https://www.getepic.com/sign-in",
    "epic!",
    "blue",
  ],
  [
    "99math",
    "Math",
    "Build confidence with math facts.",
    "https://www.99math.com/",
    "99",
    "orange",
  ],
  [
    "Blooket",
    "Games",
    "Review what you know, together.",
    "https://www.blooket.com/",
    "B",
    "purple",
  ],
  [
    "TypingClub",
    "Typing",
    "Give your fingers a little practice.",
    "https://minnetonka-christian2.edclub.com",
    "abc",
    "blue",
  ],
  [
    "Scholar Dollars",
    "Classroom",
    "Visit our classroom rewards app.",
    "https://scholar-dollars.onrender.com/",
    "$",
    "green",
  ],
  [
    "Kids Dictionary",
    "Reading",
    "Discover a new word.",
    "https://www.merriam-webster.com/kids",
    "Aa",
    "orange",
  ],
  [
    "Boddle",
    "Math",
    "Explore a world of math practice.",
    "https://play.boddlelearning.com/",
    "bo",
    "purple",
  ],
  [
    "Prodigy",
    "Math",
    "An adventure in learning.",
    "https://sso.prodigygame.com/game/login?rid=0d38cf45-d04a-4388-9b7e-afee241ba981",
    "P",
    "green",
  ],
  [
    "MAP Testing",
    "Assessment",
    "Open when your teacher asks.",
    "https://test.mapnwea.org/",
    "MAP",
    "blue",
  ],
].map(([name, subject, description, url, initials, color]) => ({
  name,
  subject,
  description,
  url,
  initials,
  color,
}));
export const familyLinks = [
  [
    "AE Connect",
    "School account and family information",
    "https://aeconnect.adventisteducation.org/school/minnetonka-christian-academy/entry-screen",
  ],
  [
    "School calendar",
    "Dates to keep on your radar",
    "https://www.minnetonkachristian.com/_files/ugd/d6869a_8c869e4887f445f18895de523686b2e6.pdf",
  ],
  [
    "SchoolStatus",
    "Stay connected with school",
    "https://connect.schoolstatus.com/users/sign_in",
  ],
  [
    "MCA website",
    "Minnetonka Christian Academy",
    "https://www.minnetonkachristian.com/",
  ],
  [
    "School handbook",
    "A helpful reference for families",
    "https://www.minnetonkachristian.com/_files/ugd/d6869a_53e2919d30c6413ca030b0a1e44e4b27.pdf",
  ],
];
export const students = [
  { id: "robin", name: "Robin", grade: "3" as Grade },
  { id: "river", name: "River", grade: "4" as Grade },
  { id: "sage", name: "Sage", grade: "3" as Grade },
];
