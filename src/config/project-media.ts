export const projectMedia: Partial<
  Record<number, { src: string; alt: string }>
> = {
  0: {
    src: '/exhibition/aivcs-hub.jpg',
    alt: 'AIVCS web hub showing its introduction and sign-in screen',
  },
}

// Gallery labels summarize the technologies already listed in the portfolio.
export const projectDomains: Partial<Record<string, readonly string[]>> = {
  AIVCS: ['AI', 'Full stack', 'DevOps'],
  IGRIS: ['Conversational AI', 'Mobile', 'Backend'],
  'NOL Labs': ['Generative AI', 'Multimedia'],
  'Image Forensic AI': ['Computer vision', 'Backend', 'Databases'],
  OMG: ['Mobile', 'Networking'],
  MarketGenieX: ['Multi-agent AI'],
  HoloFroge: ['3D graphics', 'Web development'],
  Ascend: ['Web development'],
  FERS: ['Machine learning', 'Computer vision'],
  'My Finance Book': ['Local-first storage'],
}
