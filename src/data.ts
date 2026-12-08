export type Grade = "3" | "4";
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
  spelling: Record<Grade, string[]>;
  activities: Activity[];
  reminders: string[];
}
export const weeks: Week[] = [
  {
    id: "2026-12-07",
    label: "December 7–11, 2026",
    theme: "Small acts. Big kindness.",
    announcement:
      "This week, we’re noticing the little ways we can make someone’s day brighter. Let’s learn, explore, and be kind together!",
    verse:
      "And be ye kind one to another, tenderhearted, forgiving one another, even as God for Christ’s sake hath forgiven you.",
    reference: "Ephesians 4:32",
    translation: "KJV",
    spelling: {
      "3": [
        "kindness",
        "helpful",
        "giving",
        "friend",
        "gentle",
        "thankful",
        "caring",
        "share",
      ],
      "4": [
        "compassion",
        "generosity",
        "encourage",
        "thoughtful",
        "community",
        "forgiveness",
        "gratitude",
        "neighbor",
      ],
    },
    activities: [
      {
        id: "outside",
        title: "Take a wonder walk",
        category: "EXPLORE",
        description:
          "Head outside with a grown-up. Find three signs of winter and tell someone what you noticed.",
        icon: "leaf",
      },
      {
        id: "read",
        title: "Read somewhere cozy",
        category: "READ",
        description:
          "Find a cozy spot and read for 20 minutes. Share your favorite part with someone at home.",
        icon: "book",
      },
      {
        id: "create",
        title: "Make someone smile",
        category: "CREATE",
        description:
          "Make a card or drawing for someone who could use a little kindness.",
        icon: "pencil",
      },
      {
        id: "help",
        title: "Be a helping hand",
        category: "CONNECT",
        description:
          "Choose a helpful job at home. Do it with care, then talk about how it helped your family.",
        icon: "heart",
      },
      {
        id: "discover",
        title: "Kitchen mathematician",
        category: "DISCOVER",
        description:
          "Help a grown-up with a recipe. Look for fractions and measure the ingredients together.",
        icon: "star",
      },
    ],
    reminders: [
      "Bring a book you love for cozy reading.",
      "Look for a chance to encourage a friend.",
    ],
  },
  {
    id: "2026-11-30",
    label: "November 30–December 4, 2026",
    theme: "There’s wonder everywhere.",
    announcement:
      "A week of curiosity, good questions, and discoveries big and small.",
    verse:
      "This is the day which the LORD hath made; we will rejoice and be glad in it.",
    reference: "Psalm 118:24",
    translation: "KJV",
    spelling: {
      "3": [
        "wonder",
        "winter",
        "little",
        "notice",
        "bright",
        "question",
        "nature",
        "learn",
      ],
      "4": [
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
