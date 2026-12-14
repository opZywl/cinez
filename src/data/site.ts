export const SITE = {
  name: 'Cinez',
  url: 'https://cinez-yzy.vercel.app',
  tagline: 'Cinema, no escuro.',
  description:
    'Cinema fictício com filmes em cartaz, escolha de poltrona dentro da sala em 3D e fluxo completo até o ingresso com QR code.',
  author: {
    name: 'Lucas Lima',
    handle: 'opZywl',
    portfolio: 'https://lucas-lima.xyz',
  },
  socials: [
    { id: 'github', label: 'GitHub', href: 'https://github.com/opZywl' },
    { id: 'linkedin', label: 'LinkedIn', href: 'https://www.linkedin.com/in/lucsp-lima/' },
    { id: 'instagram', label: 'Instagram', href: 'https://instagram.com/lucsp.lima' },
    { id: 'x', label: 'X', href: 'https://x.com/lucsp_lima' },
    { id: 'discord', label: 'Discord', href: 'https://discord.com/invite/3XRFGeqEYD' },
    { id: 'email', label: 'Email', href: 'mailto:contato@lucas-lima.dev' },
  ],
} as const

export const REPO_URL = 'https://github.com/opZywl/cinez'

export const pageTitle = (name: string) => `${SITE.name} • ${name}`.toLowerCase()
