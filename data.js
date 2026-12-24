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
  cert: i === 1 ? "Free fundamentals certificate" : "Free CS50 certificate",
}));
