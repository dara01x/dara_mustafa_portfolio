// What a project is built with, sorted into the parts of a system.
const LAYERS: [string, string, string[]][] = [
  ["AI & data", "What it learns and calculates with", ["AI Integration", "Computer Vision", "Deep Learning", "DenseNet-121", "Matplotlib", "Medical AI", "NumPy", "OpenCV", "pandas", "Python", "PyTorch", "Scikit-learn"]],
  ["Maps", "Places and areas", ["MapLibre", "Mapbox GL", "React Map GL"]],
  ["Server", "What runs behind it", ["Express.js", "Flask", "Node.js"]],
  ["Storage", "Where everything is kept", ["Dexie", "Firebase", "Firestore", "PostgreSQL", "SQLite", "Supabase"]],
  ["Files", "What can be downloaded", ["ExcelJS", "html2canvas", "jsPDF"]],
];
const known = new Set(LAYERS.flatMap(([, , names]) => names));

/** The interface first: it is everything that belongs to no other part. */
export const layers = (technologies: string[]) =>
  [
    { name: "Interface", text: "What people see and use", with: technologies.filter((name) => !known.has(name)) },
    ...LAYERS.map(([name, text, names]) => ({ name, text, with: technologies.filter((t) => names.includes(t)) })),
  ].filter((layer) => layer.with.length);
