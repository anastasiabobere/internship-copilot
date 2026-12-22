export interface Role {
  id: string;
  name: string;
  /** Looked for in the ad's title. A title can fit more than one role. */
  pattern: RegExp;
  /** Skills the setup screen offers first. Names from skills.ts. */
  suggested: string[];
}

/** Finds words that start with one of these. (?<!\p{L}) means "no letter before it". */
const startsWith = (list: string) => new RegExp(`(?<!\\p{L})(${list})`, 'iu');

export const roles: Role[] = [
  {
    id: 'software',
    name: 'Software and data',
    pattern: startsWith(
      'software|(?<!business )developer|(web|software|app)?entwickler|(web|software)entwicklung|programmē|programmer|data|daten(?!schutz)|augmented reality|' +
        'machine learning|deep learning|(ai|ki|ml|it|qa|genai)(?!\\p{L})|mākslīg|\\p{L}*informati[ck]|devops|cloud|cyber|' +
        'information security|front-?end|back-?end|full-?stack|query engine|database|computer vision|robotics|' +
        'reinforcement learning|research scien|solutions engineer|business intelligence|web(?!inar)',
    ),
    suggested: ['Python', 'JavaScript', 'React', 'SQL', 'Git', 'Java', 'TypeScript', 'Docker', 'Machine learning', 'Data analysis'],
  },
  {
    id: 'finance',
    name: 'Finance',
    pattern: startsWith(
      'financ|finanz|finanš|accounting|accountan|\\p{L}*buchhalt|grāmatved|controlling|tax|steuer|audit|invest|treasury|bank|' +
        'transaction services|transaktionsmelde|merchant account|comptab|m&a(?!\\p{L})',
    ),
    suggested: ['Excel', 'Accounting', 'Financial analysis', 'Financial modelling', 'Controlling', 'Tax', 'Power BI', 'SAP'],
  },
  {
    id: 'marketing',
    name: 'Marketing and sales',
    pattern: startsWith(
      '\\p{L}*marketing|mārketing|sales|vertrieb|content|social media|brand|employer branding|crm(?!\\p{L})|growth|kommunikation|' +
        'communicati|seo(?!\\p{L})|copywrit|business develop|sdr(?!\\p{L})|(conseill\\p{L}* de )?vente|verkäuf|pārdoš|e-?commerce|' +
        'e-?store|e-?merchandis|customer|kunden|key account|partnership|event|outreach|public relations',
    ),
    suggested: ['Online marketing', 'Social media', 'Content writing', 'SEO', 'CRM', 'Sales', 'Market research', 'Canva', 'Google Analytics'],
  },
  {
    id: 'design',
    name: 'Design and media',
    pattern: startsWith(
      '\\p{L}*design|dizain|(ux|ui)(?!\\p{L})|grafik|grafisk|graphi|creative|motion|stylist|video|visual|media production|foto|photo(?!v)|architekt|architect',
    ),
    suggested: ['Figma', 'Graphic design', 'UX design', 'Photoshop', 'Illustrator', 'InDesign', 'Video editing', 'After Effects'],
  },
  {
    id: 'hr',
    name: 'HR',
    pattern: startsWith('hr(?!\\p{L})|human resources|people|recruit|talent|personal(wesen|abteilung|referent|entwicklung|vadīb)'),
    suggested: ['Recruiting', 'Microsoft Office', 'Excel', 'Employment law', 'Payroll', 'Event planning', 'Data analysis'],
  },
  {
    id: 'engineering',
    name: 'Engineering and science',
    pattern: startsWith(
      'hardware|mechani|mechatron|maschinenbau|elektr|electr|manufactur|verfahrenstechnik|propulsion|structures|launch vehicle|' +
        'ground systems|flight|quality|qualität|prototyp|bouw|bau(?!\\p{L})|photovoltaik|\\p{L}*energie|robot|systems & control|simulation|' +
        'aerospace|machine-|inženier|molecular|biolog|chemi|physi|laborator|labor(?!\\p{L})|teleoperation|research engineer|recherche|r&d|engineering /',
    ),
    suggested: ['CAD', 'MATLAB', 'Python', 'Electronics', 'Simulation', 'Quality management', 'Laboratory work', 'Excel'],
  },
  {
    id: 'business',
    name: 'Business, law and operations',
    pattern: startsWith(
      'operation|\\p{L}*projekt|project|product manage|program manage|\\p{L}*management|strateg|supply|logist|loģist|legal|jurist|jurid|' +
        'recht|law(?!\\p{L})|droit|contract|procure|einkauf|consult|beratung|founder|office|compliance|datenschutz|privacy|' +
        'wirtschaft|fulfil|business|administrat|regulator',
    ),
    suggested: ['Excel', 'PowerPoint', 'Project management', 'Business analysis', 'Supply chain', 'Contract law', 'GDPR', 'Market research'],
  },
  { id: 'other', name: 'Other or unclear', pattern: /(?!)/, suggested: ['Microsoft Office', 'Customer service', 'Project management', 'Social media'] },
];
