export const defaults = {
  cream: "#fff8e7",
  ivory: "#f5efe6",
  lilac: "#dcd2f5",
  peach: "#f7cdbb",
  sage: "#c8dec7",
  blue: "#c9e1f5",
  yellow: "#f6e5a3",
  ink: "#29283b",
  headline: "Big AI dreams.",
  second: "Tiny budget?",
  cta: "Find my free courses",
  font: "Kalam",
  motion: true,
  show: true,
  feature: 0,
  banner: "",
};
const hf = "https://huggingface.co/learn/agents-course/unit0/introduction";
export const courses = [
  [
    "python",
    "Programming with Python",
    "Python for AI",
    10,
    "Write functions, test your code and work with files before tackling machine learning.",
    "code",
  ],
  [
    "agents",
    "AI Agents Course",
    "AI Agents",
    0,
    "Build tool-using agents with language models and test them on real tasks.",
    "bot",
  ],
  [
    "ai",
    "Artificial Intelligence with Python",
    "Machine Learning",
    7,
    "Explore search, uncertainty and neural networks by building intelligent programs.",
    "brain",
  ],
  [
    "sql",
    "Databases with SQL",
    "Data Science",
    7,
    "Query, join and organise relational data for your next analysis.",
    "database",
  ],
  [
    "r",
    "Programming with R",
    "Data Science",
    7,
    "Transform tables, plot data and test functions in R.",
    "chart-column",
  ],
].map(([id, title, topic, weeks, summary, icon], i) => ({
  id,
  title: i === 1 ? title : "CS50’s Introduction to " + title,
  topic,
  weeks,
  summary,
  icon,
  provider: i === 1 ? "Hugging Face" : "Harvard CS50",
  level: i === 2 ? "Intermediate" : "Beginner",
  duration: weeks ? weeks + " weeks" : "Not specified",
  url: i === 1 ? hf : "https://cs50.harvard.edu/" + id + "/",
  evidence: i === 1 ? hf : "https://cs50.harvard.edu/" + id + "/certificate/",
  condition:
    i === 1
      ? "Complete Unit 1 for the fundamentals credential. Full certification requires the final challenge."
      : "Score at least 70% on each " +
        (i === 2 ? "project." : "problem and the final project.") +
        " The free CS50 certificate is separate from the paid edX verified certificate.",
  freeCertificate: true,
  cert: i === 1 ? "Free fundamentals certificate" : "Free CS50 certificate",
}));

const microsoft =
  "https://github.com/microsoft/generative-ai-for-beginners/blob/main/";
export const promptPath = [
  "genai",
  "writing",
  "prompts",
  "guide",
  "advanced",
  "responsible",
];
const skills = [
  [
    "genai",
    "Introduction to Generative AI and Large Language Models",
    "Generative AI",
    "Explore how language models generate text and where they fit in everyday work.",
    "01-introduction-to-genai",
  ],
  [
    "writing",
    "Prompting",
    "Prompt Writing",
    "Write a ChatGPT prompt for a work task. Give it context, specify the output format and refine the response.",
    "https://academy.openai.com/public/clubs/work-users-ynjqu/resources/prompting",
    "OpenAI Academy",
    "Resource",
  ],
  [
    "prompts",
    "Prompt Engineering Fundamentals",
    "Prompt Engineering",
    "Practise prompt writing with instructions, examples and context. Use a template to make a task repeatable.",
    "04-prompt-engineering-fundamentals",
  ],
  [
    "guide",
    "Prompt Engineering Guide",
    "Prompt Engineering",
    "Study prompt writing from basic instructions to examples and techniques for more consistent answers.",
    "https://learnprompting.org/docs/introduction",
    "Learn Prompting",
    "Guide",
  ],
  [
    "advanced",
    "Creating Advanced Prompts",
    "Prompt Writing",
    "Use few-shot prompting and other prompt engineering techniques to compare how examples change model outputs.",
    "05-advanced-prompts",
  ],
  [
    "responsible",
    "Using Generative AI Responsibly",
    "Responsible AI",
    "Identify risks such as harmful or unreliable answers and learn how to evaluate and reduce them.",
    "03-using-generative-ai-responsibly",
  ],
];
for (const [
  id,
  title,
  topic,
  summary,
  path,
  provider = "Microsoft",
  format = "Lesson",
] of skills) {
  const url = provider === "Microsoft" ? microsoft + path + "/README.md" : path;
  courses.push({
    id,
    title,
    topic,
    summary,
    provider,
    format,
    url,
    evidence: url,
    icon: "sparkles",
    weeks: 0,
    duration: "Not specified",
    level: id === "advanced" ? "Intermediate" : "Beginner",
    freeCertificate: false,
    cert: "Certificate not verified",
    condition:
      (provider === "Microsoft"
        ? "Part of Microsoft’s Generative AI for Beginners course. "
        : "") +
      "The reading is free. Optional exercises may require an account or paid model access.",
  });
}
