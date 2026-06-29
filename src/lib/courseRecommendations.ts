const PLATFORM_URL_TEMPLATES: Record<string, (q: string) => string> = {
  "Udemy": (q) => `https://www.udemy.com/courses/search/?q=${encodeURIComponent(q)}`,
  "Coursera": (q) => `https://www.coursera.org/search?query=${encodeURIComponent(q)}`,
  "LinkedIn Learning": (q) => `https://www.linkedin.com/learning/search?keywords=${encodeURIComponent(q)}`,
  "Pluralsight": (q) => `https://www.pluralsight.com/search?q=${encodeURIComponent(q)}`,
  "edX": (q) => `https://www.edx.org/search?q=${encodeURIComponent(q)}`,
  "DataCamp": (q) => `https://www.datacamp.com/search?q=${encodeURIComponent(q)}`,
  "freeCodeCamp": (q) => `https://www.freecodecamp.org/news/search/?query=${encodeURIComponent(q)}`,
  "Codecademy": (q) => `https://www.codecademy.com/search?query=${encodeURIComponent(q)}`,
  "Microsoft Learn": (q) => `https://learn.microsoft.com/en-us/training/browse/?terms=${encodeURIComponent(q)}`,
  "Google Cloud Training": (_q) => `https://cloud.google.com/learn/training`,
  "A Cloud Guru": (_q) => `https://www.pluralsight.com/cloud-guru`,
  "HubSpot Academy": (_q) => `https://academy.hubspot.com/`,
  "Trailhead": (_q) => `https://trailhead.salesforce.com/`,
  "Google Skillshop": (_q) => `https://skillshop.withgoogle.com/`,
  "SAP Learning Hub": (_q) => `https://learning.sap.com/`,
  "MongoDB University": (_q) => `https://learn.mongodb.com/`,
  "Redis University": (_q) => `https://university.redis.com/`,
  "TryHackMe": (_q) => `https://tryhackme.com/`,
  "Hack The Box Academy": (_q) => `https://academy.hackthebox.com/`,
  "Interaction Design Foundation": (_q) => `https://www.interaction-design.org/`,
  "dbt Learn": (_q) => `https://learn.getdbt.com/`,
  "Kaggle": (_q) => `https://www.kaggle.com/learn`,
  "Linux Foundation": (q) => `https://training.linuxfoundation.org/training/?s=${encodeURIComponent(q)}`,
  "Scrum.org": (_q) => `https://www.scrum.org/professional-scrum-certifications`,
  "Atlassian University": (_q) => `https://www.atlassian.com/university`,
  "Oracle University": (_q) => `https://education.oracle.com/`,
  "Adobe eLearning": (_q) => `https://learning.adobe.com/`,
};

export function buildCourseUrl(platform: string, searchQuery: string): string {
  const fn = PLATFORM_URL_TEMPLATES[platform];
  return fn ? fn(searchQuery) : `https://www.google.com/search?q=${encodeURIComponent(searchQuery + " " + platform + " course")}`;
}
