export interface Skill {
  name: string;
  /** Other ways to write it. */
  aliases?: string[];
  /** For names that are also ordinary words: "Go" is a language, "go" is not. */
  caseSensitive?: boolean;
}

/** The one fixed list. Everything the app shows or scores uses these names. */
export const skills: Skill[] = [
  // Programming languages
  { name: 'JavaScript', aliases: ['JS', 'ES6', 'ECMAScript'] },
  { name: 'TypeScript', aliases: ['TS'] },
  { name: 'Python' },
  { name: 'Java', caseSensitive: true },
  { name: 'C', caseSensitive: true },
  { name: 'C++', aliases: ['CPP', 'C/C++'] },
  { name: 'C#', aliases: ['CSharp', 'C-Sharp'] },
  { name: 'Go', aliases: ['Golang', 'GoLang'], caseSensitive: true },
  { name: 'Rust', caseSensitive: true },
  { name: 'Kotlin' },
  { name: 'Swift', caseSensitive: true },
  { name: 'PHP' },
  { name: 'Ruby', aliases: ['Ruby on Rails'] },
  { name: 'Scala', caseSensitive: true },
  { name: 'R', caseSensitive: true },
  { name: 'MATLAB' },
  { name: 'Bash', aliases: ['Shell scripting', 'Shell scripts'] },

  // Web
  { name: 'HTML', aliases: ['HTML5'] },
  { name: 'CSS', aliases: ['CSS3', 'SCSS', 'Sass'] },
  { name: 'React', aliases: ['React.js', 'ReactJS'], caseSensitive: true },
  { name: 'Angular' },
  { name: 'Vue', aliases: ['Vue.js', 'VueJS'] },
  { name: 'Node.js', aliases: ['NodeJS', 'Node'] },
  { name: 'Spring Boot', aliases: ['Spring'], caseSensitive: true },
  { name: 'Django' },
  { name: '.NET', aliases: ['dotnet', 'ASP.NET'] },
  { name: 'REST APIs', aliases: ['REST', 'RESTful', 'REST API'], caseSensitive: true },
  { name: 'GraphQL' },

  // Data and AI
  { name: 'SQL' },
  { name: 'PostgreSQL', aliases: ['Postgres'] },
  { name: 'MySQL' },
  { name: 'MongoDB' },
  { name: 'Pandas' },
  { name: 'NumPy' },
  { name: 'Apache Spark', aliases: ['Spark', 'PySpark'], caseSensitive: true },
  { name: 'Machine learning', aliases: ['ML', 'Maschinelles Lernen', 'Deep learning', 'mašīnmācīšanās'] },
  { name: 'PyTorch' },
  { name: 'TensorFlow' },
  { name: 'LLMs', aliases: ['LLM', 'Large language models', 'Large language model', 'Generative AI', 'GenAI'] },
  { name: 'Computer vision' },
  { name: 'Statistics', aliases: ['Statistik', 'statistiques', 'statistical analysis'] },
  { name: 'Data analysis', aliases: ['Data analytics', 'Datenanalyse', 'analyse de données', 'datu analīze'] },
  { name: 'Excel', aliases: ['Microsoft Excel', 'MS Excel'], caseSensitive: true },
  { name: 'Power BI', aliases: ['PowerBI'] },
  { name: 'Tableau', caseSensitive: true },
  { name: 'Looker' },
  { name: 'Qiskit' },

  // Cloud, tools and testing
  { name: 'Git', caseSensitive: true },
  { name: 'GitHub Actions' },
  { name: 'CI/CD', aliases: ['CI-CD', 'Continuous integration'] },
  { name: 'Docker' },
  { name: 'Kubernetes', aliases: ['K8s'] },
  { name: 'Terraform' },
  { name: 'AWS', aliases: ['Amazon Web Services'] },
  { name: 'Azure' },
  { name: 'Google Cloud', aliases: ['GCP', 'Google Cloud Platform'] },
  { name: 'Linux', aliases: ['Unix'] },
  { name: 'Playwright' },
  { name: 'Selenium' },
  { name: 'Cypress' },
  { name: 'Embedded systems', aliases: ['Embedded software', 'Embedded'] },
  { name: 'ROS', aliases: ['ROS2', 'ROS 2'], caseSensitive: true },
  { name: 'CAD', aliases: ['SolidWorks', 'CATIA', 'AutoCAD'], caseSensitive: true },

  // Design, office and business tools
  { name: 'Figma' },
  { name: 'Photoshop' },
  { name: 'Illustrator', caseSensitive: true },
  { name: 'InDesign' },
  { name: 'Canva' },
  { name: 'Video editing', aliases: ['Premiere Pro', 'Videoschnitt', 'DaVinci Resolve', 'Final Cut'] },
  { name: 'PowerPoint', aliases: ['Microsoft PowerPoint'] },
  { name: 'Microsoft Office', aliases: ['MS Office', 'MS-Office', 'Office 365', 'Microsoft 365'] },
  { name: 'Google Workspace', aliases: ['Google Sheets', 'G Suite'] },
  { name: 'Salesforce' },
  { name: 'HubSpot' },
  { name: 'SAP', caseSensitive: true },
  { name: 'Jira' },
  { name: 'Notion', caseSensitive: true },
  { name: 'SEO', aliases: ['Search engine optimization'] },
  { name: 'Google Analytics', aliases: ['GA4'] },
  { name: 'Google Ads', aliases: ['AdWords'] },
  { name: 'Meta Ads', aliases: ['Facebook Ads'] },
  { name: 'n8n' },
  { name: 'Zapier' },
  { name: 'Project management', aliases: ['Projektmanagement', 'gestion de projet', 'projektu vadība'] },
];
