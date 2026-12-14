export interface Project {
  name: string
  title?: string
  description: string[]
  tech?: string[]
  status?: string
  repo?: string
  live?: string
}
const location = 'Hyderabad, India'
const institution = 'Sri Indu College of Engineering and Technology'

export const profile = {
  "name": "P. Sumanth Rayalu",
  "role": "AI & Software Developer",
  "identity": "Engineer. Creator. Visionary.",
  "bio": [
    "I am a Computer Science and Engineering student passionate about artificial intelligence, software engineering and creative technology. I enjoy transforming ambitious ideas into intelligent systems, functional applications and immersive digital experiences.",
    "My interests span machine learning, full-stack development, AI-powered automation and interactive technologies. I approach development as both an engineering discipline and a creative process, continuously exploring how technology can solve problems and create meaningful experiences."
  ],
  "details": [
    [
      "Location",
      location
    ],
    [
      "Education",
      "B.Tech Computer Science and Engineering"
    ],
    [
      "Institution",
      institution
    ],
    [
      "Focus",
      "Artificial Intelligence and Software Engineering"
    ],
    [
      "Current academic status",
      "Final-year student"
    ]
  ],
  "closing": "Driven by curiosity. Defined by creation."
}
export const skills = [
  {
    "category": "Artificial Intelligence",
    "items": [
      "Machine Learning",
      "Deep Learning",
      "Natural Language Processing",
      "Computer Vision",
      "Generative AI",
      "Multimodal AI"
    ]
  },
  {
    "category": "Programming and Software Engineering",
    "items": [
      "Python",
      "Java",
      "C",
      "Data Structures and Algorithms",
      "Git",
      "Version Control"
    ]
  },
  {
    "category": "Application Development",
    "items": [
      "React",
      "JavaScript",
      "HTML",
      "CSS",
      "Flutter"
    ]
  },
  {
    "category": "Backend and Databases",
    "items": [
      "FastAPI",
      "Flask",
      "REST APIs",
      "SQL",
      "MySQL",
      "MongoDB"
    ]
  },
  {
    "category": "Creative Technology and Deployment",
    "items": [
      "Three.js",
      "Interactive Web Experiences",
      "AI Creative Pipelines",
      "Vercel",
      "Render",
      "PyPI"
    ]
  }
]
export const projects: Project[] = [
  {
    "name": "AIVCS",
    "title": "AI-Native Version Control System",
    "description": [
      "A custom version control ecosystem designed around modern software development and AI-assisted workflows. It combines a Python-based version control engine, command-line interface and interactive web hub.",
      "Implemented capabilities include repository initialization, file staging, commits, change tracking, diffs, commit history, repository management and remote operations.",
      "AI-assisted capabilities remain experimental."
    ],
    "tech": [
      "Python",
      "FastAPI",
      "React",
      "MongoDB",
      "Vercel",
      "Render",
      "PyPI"
    ],
    "status": "Developed and deployed.",
    "repo": "https://github.com/Sumanth-Rayalu/AIVCS",
    "live": "https://aivcs.vercel.app"
  },
  {
    "name": "IGRIS",
    "title": "Intelligent AI Voice Assistant",
    "description": [
      "A voice-first personal assistant concept designed to bridge natural conversation and practical digital actions. IGRIS explores intelligent interaction, task execution, contextual assistance and an expressive digital personality."
    ],
    "tech": [
      "Flutter",
      "FastAPI",
      "speech recognition",
      "text-to-speech",
      "NLP"
    ],
    "status": "In development."
  },
  {
    "name": "NOL Labs",
    "title": "Multimodal Creative Pipeline",
    "description": [
      "An experimental creative platform combining AI-powered image generation, conversational video generation and adaptive music generation into a unified multimedia workflow."
    ],
    "tech": [
      "Nano Banana",
      "Gemini Omni",
      "Lyria",
      "generative AI APIs"
    ]
  },
  {
    "name": "Image Forensic AI",
    "description": [
      "An image authenticity analysis application combining AI-generated image classification with image metadata inspection and forensic indicators."
    ],
    "tech": [
      "Python",
      "Flask",
      "Hugging Face",
      "computer vision",
      "MySQL"
    ],
    "repo": "https://github.com/Sumanth-Rayalu/AI-Image-forensic"
  },
  {
    "name": "OMG",
    "title": "Offline Multiplayer Game",
    "description": [
      "A mobile multiplayer gaming system designed to support local-network gameplay without requiring an active internet connection."
    ],
    "tech": [
      "Flutter",
      "Dart",
      "TCP sockets",
      "Android networking"
    ]
  },
  {
    "name": "MarketGenieX",
    "description": [
      "An experimental multi-agent AI system exploring intelligent marketing workflows and coordinated AI assistance."
    ],
    "tech": [
      "Multi-agent AI"
    ]
  },
  {
    "name": "HoloFroge",
    "description": [
      "An interactive three-dimensional painting experience exploring creative expression inside a digital 3D environment."
    ],
    "repo": "https://github.com/Sumanth-Rayalu/HoloFroge",
    "tech": [
      "TypeScript",
      "3D graphics"
    ]
  },
  {
    "name": "Ascend",
    "description": [
      "A productivity application exploring intelligent organization, task management and personal productivity."
    ],
    "repo": "https://github.com/Sumanth-Rayalu/ascend",
    "tech": [
      "TypeScript",
      "HTML",
      "CSS"
    ]
  },
  {
    "name": "FERS",
    "title": "Facial Emotion Recognition System",
    "description": [
      "A machine learning project exploring facial expression classification using convolutional neural networks and image-based emotion recognition."
    ],
    "tech": [
      "Convolutional neural networks",
      "Image classification"
    ]
  },
  {
    "name": "My Finance Book",
    "description": [
      "A local-first personal finance management application designed around income and expense tracking, transaction filtering and private financial record management."
    ],
    "tech": [
      "Local-first storage"
    ]
  }
]
export const milestones = [
  {
    "name": "GDG Hyderabad DevFest 2026",
    "detail": "Participation in the developer community technology event held on October 24, 2026, at JRC Convention, Hyderabad."
  },
  {
    "name": "AIVCS Package Publication",
    "detail": "Publication of the custom AIVCS core package on PyPI."
  },
  {
    "name": "Full-Stack Project Deployment",
    "detail": "Deployment of the AIVCS web ecosystem using Vercel, Render and MongoDB Atlas."
  },
  {
    "name": "Engineering Project Development",
    "detail": "Experience developing software engineering and AI-based academic and personal projects."
  }
]
export const education = {
  degree: 'Bachelor of Technology', programme: 'Computer Science and Engineering',
  institution, location,
  start: '2023', end: '2027', status: 'Currently pursuing final year.',
  subjects: ["Data Structures and Algorithms","Artificial Intelligence","Machine Learning","Computer Networks","Database Management Systems","Software Engineering","Cloud Computing","Web Technologies"]
}
export const contact = [
  {label: 'GitHub', href: 'https://github.com/Sumanth-Rayalu'},
  {label: 'LinkedIn', href: 'https://www.linkedin.com/in/pula-sumanth-rayalu/'}
]
export const chapters = {
  identity: ['02', 'The Identity', 'Beyond the Code.'],
  arsenal: ['03', 'The Arsenal', 'Tools of Creation.', 'The technologies behind my ideas.'],
  creations: ['04', 'The Creations', 'Ideas Made Real.', 'Selected engineering and creative experiments.'],
  journey: ['05', 'The Journey', 'Built Through Learning.'],
  milestones: ['06', 'The Milestones', 'Beyond the Classroom.'],
  connection: ['07', 'The Connection', 'Great Things Begin With a Conversation.', 'Open to opportunities, collaborations and ambitious ideas.']
} as const
